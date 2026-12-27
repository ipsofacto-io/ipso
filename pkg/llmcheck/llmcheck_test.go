package llmcheck

import (
	"errors"
	"strings"
	"testing"
)

func TestParseAndValidateRequiresFixturesWhenBlocking(t *testing.T) {
	noDeny := []byte(`{
		"version": 1,
		"target": "json-snapshot",
		"rubric": "Production firewall policies must deny default 0.0.0.0/0 egress.",
		"fixtures": [
			{"id": "deny-all", "expect": "allow", "input": "{\"egress\": \"deny\"}"}
		]
	}`)
	if _, err := ParseAndValidate(noDeny, "json-snapshot", false); err != nil {
		t.Fatalf("warn/advise mode rejected valid spec: %v", err)
	}
	_, err := ParseAndValidate(noDeny, "json-snapshot", true)
	var coded *Error
	if !errors.As(err, &coded) || coded.Code != CodeFixturesRequired {
		t.Fatalf("err = %v, want code %s", err, CodeFixturesRequired)
	}

	complete := []byte(`{
		"version": 1,
		"target": "json-snapshot",
		"rubric": "Production firewall policies must deny default 0.0.0.0/0 egress.",
		"fixtures": [
			{"id": "deny-all", "expect": "allow", "input": "{\"default_egress\": \"deny\"}"},
			{"id": "open-internet", "expect": "deny", "input": "{\"default_egress\": \"0.0.0.0/0 allow\"}"}
		]
	}`)
	spec, err := ParseAndValidate(complete, "json-snapshot", true)
	if err != nil {
		t.Fatalf("ParseAndValidate complete: %v", err)
	}
	raw, err := MarshalCanonical(spec)
	if err != nil {
		t.Fatalf("MarshalCanonical: %v", err)
	}
	if !strings.Contains(string(raw), `"open-internet"`) {
		t.Fatalf("canonical output missing fixture: %s", raw)
	}
}

func TestVerifyAnswerEnforcesVerbatimQuote(t *testing.T) {
	input := `{"rule": "egress-default", "cidr": "0.0.0.0/0", "action": "allow"}`
	okAns, err := VerifyAnswer(input, []byte(`{"verdict":"fail","findings":[{"quote":"\"cidr\": \"0.0.0.0/0\", \"action\": \"allow\"","message":"Default internet egress is allowed."}]}`))
	if err != nil {
		t.Fatalf("VerifyAnswer valid quote: %v", err)
	}
	if okAns.Verdict != "fail" || len(okAns.Findings) != 1 {
		t.Fatalf("ans = %+v", okAns)
	}

	_, err = VerifyAnswer(input, []byte(`{"verdict":"fail","findings":[{"quote":"0.0.0.0/0 -> allow","message":"Paraphrased quote."}]}`))
	var coded *Error
	if !errors.As(err, &coded) || coded.Code != CodeUngroundedQuote {
		t.Fatalf("err = %v, want %s", err, CodeUngroundedQuote)
	}

	_, err = VerifyAnswer(input, []byte(`{"verdict":"fail","findings":[]}`))
	if !errors.As(err, &coded) || coded.Code != CodeInvalidAnswer {
		t.Fatalf("err = %v, want %s", err, CodeInvalidAnswer)
	}
}

func TestRedactStripsSecretsAndEmails(t *testing.T) {
	raw := "owner=alice@example.com\nAuthorization: Bearer ipsocli_1234567890abcdefghij\napi_key = \"supersecretvalue123\"\n-----BEGIN EC PRIVATE " + "KEY-----\n" + strings.Repeat("abcd", 16) + "\n-----END EC PRIVATE " + "KEY-----"
	got := Redact(raw)
	for _, secret := range []string{"alice@example.com", "ipsocli_1234567890abcdefghij", "supersecretvalue123", "BEGIN EC PRIVATE KEY"} {
		if strings.Contains(got, secret) {
			t.Fatalf("Redact leaked %q in %q", secret, got)
		}
	}
}

func TestRedactKnowsTheNamesOfSecrets(t *testing.T) {
	for _, name := range []string{
		"password", "DB_PASSWORD", "PGPASSWORD", "dbPassword", "DB_PASS", "db_pass", "$dbpass", "passwd", "Pwd", "passphrase",
		"token", "refreshToken", "secret", "client_secret", "SECRET_KEY", "secret_key_base", "SecretString", "secret_data", "secretValue",
		"api_key", "API key", "aws_secret_access_key", "AccountKey", "privateKey",
	} {
		if got, want := Redact(name+"=fake"), name+"=[REDACTED_SECRET]"; got != want {
			t.Errorf("got %q, want %q", got, want)
		}
	}
}

func TestRedactRemovesOnlyTheSecret(t *testing.T) {
	// Built from repeated words, so that a secret scanner does not read these fakes as credentials.
	fake := strings.Repeat("fake", 6)
	keyBegin, keyEnd := "-----BEGIN PRIVATE "+"KEY-----", "-----END PRIVATE "+"KEY-----"
	keyLine := strings.Repeat("fake", 16)
	for _, tc := range []struct{ name, input, want string }{
		{"password", "password: " + fake, "password: [REDACTED_SECRET]"},
		{"api key", "api_key=" + fake, "api_key=[REDACTED_SECRET]"},
		{"name with a prefix", "DB_PASSWORD=" + fake, "DB_PASSWORD=[REDACTED_SECRET]"},
		{"AWS secret key", "aws_secret_access_key = " + fake, "aws_secret_access_key = [REDACTED_SECRET]"},
		{"token", "token: " + fake, "token: [REDACTED_SECRET]"},
		{"short value", "password: fake", "password: [REDACTED_SECRET]"},
		{"digits", "password: 1234", "password: [REDACTED_SECRET]"},
		{"value before another word", "DB_PASSWORD=fake PORT=5432", "DB_PASSWORD=[REDACTED_SECRET] PORT=5432"},
		{"value that looks like code", "password=Xk9(fake$vL", "password=[REDACTED_SECRET]"},
		{"value with brackets", "password=fa(ke)fake", "password=[REDACTED_SECRET]"},
		{"value with brackets at its end", "password=f1a2k3e4fake(fake)", "password=[REDACTED_SECRET])"},
		{"value before other code", "password=fake,if(a){b=c}", "password=[REDACTED_SECRET],if(a){b=c}"},
		{"value before code in brackets", "password=fake,(()=>{runNow(a)})()", "password=[REDACTED_SECRET],(()=>{runNow(a)})()"},
		{"value with a dot", "password: fake.fake", "password: [REDACTED_SECRET]"},
		{"value that looks like a file", "password: Fake.pem", "password: [REDACTED_SECRET]"},
		{"value that starts with a dollar sign", "password: $fake9", "password: [REDACTED_SECRET]"},
		{"value that starts with a backslash", `password: \fake`, "password: [REDACTED_SECRET]"},
		{"value that ends the name", "password: word", "password: [REDACTED_SECRET]"},
		{"text after a variable", "password: ${PREFIX}fake", "password: [REDACTED_SECRET]"},
		{"value that starts with a statement", "password:\n  pass-fake", "password:\n  [REDACTED_SECRET]"},

		// NAME=value in a settings file or a shell is text, even when it looks like code.
		{"setting that looks like a call", "export DB_PASSWORD=fake(word)", "export DB_PASSWORD=[REDACTED_SECRET])"},
		{"property that looks like a call", "HOST=db\ndb.password=fake(word)", "HOST=db\ndb.password=[REDACTED_SECRET])"},
		{"setting in quotes that looks like a call", `- "DB_PASSWORD=fake(word)"`, `- "DB_PASSWORD=[REDACTED_SECRET])"`},
		{"option that looks like a call", "run --password=fake(word)", "run --password=[REDACTED_SECRET])"},
		{"setting that looks like a member", "DB_PASSWORD=fake.password", "DB_PASSWORD=[REDACTED_SECRET]"},
		{"setting that looks like a type", "DB_PASSWORD=Fake<word>", "DB_PASSWORD=[REDACTED_SECRET]"},
		{"word and number in brackets", "password: Fake(2026)", "password: [REDACTED_SECRET])"},

		{"quoted value with spaces", `password: "\"fake\" and fake"`, `password: "[REDACTED_SECRET]"`},
		{"quote inside other quotes", `password: 'fake "fake" fake'`, `password: '[REDACTED_SECRET]'`},
		{"quote that is doubled", `password: 'fa''ke'`, `password: '[REDACTED_SECRET]'`},
		{"quote that is escaped", `password: 'fa\'ke'`, `password: '[REDACTED_SECRET]'`},
		{"quote that never closes", `password: "fake`, `password: "[REDACTED_SECRET]`},

		{"value on the next line in a diff", "+const apiKey =\n+  \"fake\"", "+const apiKey =\n+  \"[REDACTED_SECRET]\""},
		{"value on the next line before a comment", "password:\n  fakefake # note", "password:\n  [REDACTED_SECRET] # note"},
		{"value on the next line before an operator", "apiKey =\n  \"fake\" + suffix", "apiKey =\n  \"[REDACTED_SECRET]\" + suffix"},
		{"value under its label", "Password:\nfake", "Password:\n[REDACTED_SECRET]"},
		{"YAML block", "password: |-\n  fakefake==", "password: |-\n  [REDACTED_SECRET]"},
		{"YAML block with Windows line breaks", "password: |\r\n  fake \r\nport: 5432", "password: |\r\n  [REDACTED_SECRET] \r\nport: 5432"},
		{"YAML in one line", "- {name: DB_PASSWORD, value: fake}", "- {name: DB_PASSWORD, value: [REDACTED_SECRET]}"},
		{"Kubernetes variable", "- name: DB_PASSWORD\n  value: fake", "- name: DB_PASSWORD\n  value: [REDACTED_SECRET]"},
		{"Kubernetes variable in a diff", "+- name: DB_PASSWORD\n+  value: fake", "+- name: DB_PASSWORD\n+  value: [REDACTED_SECRET]"},
		{"container variable in JSON", `{"name":"DB_PASSWORD","value":"fake"}`, `{"name":"DB_PASSWORD","value":"[REDACTED_SECRET]"}`},
		{"nested name", `secret: {password: "fake"}`, `secret: {password: "[REDACTED_SECRET]"}`},
		{"name in quotes on the next line", "secret:\n  \"password\": \"fake\"", "secret:\n  \"password\": \"[REDACTED_SECRET]\""},
		{"shell on the next line", "secret:\n  DB_PASSWORD=\"fake\"", "secret:\n  DB_PASSWORD=\"[REDACTED_SECRET]\""},
		{"pull secret", `pullSecret: '{"auths":{"registry":{"auth":"fake"}}}'`, `pullSecret: '[REDACTED_SECRET]'`},
		{"connection string", "Server=db;Password=fake;Encrypt=no", "Server=db;Password=[REDACTED_SECRET];Encrypt=no"},
		{"query string", "/v1/items?token=fake&page=2", "/v1/items?token=[REDACTED_SECRET]&page=2"},

		{"JSON inside JSON", `"{\"password\":\"fa\\ke\",\"port\":5432}"`, `"{\"password\":\"[REDACTED_SECRET]\",\"port\":5432}"`},
		{"JSON inside JSON without its end", `"{\"password\":\"fake`, `"{\"password\":\"[REDACTED_SECRET]`},
		{"shell inside JSON", `{"run":"DB_PASSWORD=fake\nHOST=db"}`, `{"run":"DB_PASSWORD=[REDACTED_SECRET]\nHOST=db"}`},
		{"YAML inside JSON", `{"yaml":"- name: DB_PASSWORD\n  value: fake\n"}`, `{"yaml":"- name: DB_PASSWORD\n  value: [REDACTED_SECRET]\n"}`},
		{"YAML block inside JSON", `{"yaml":"password: |\r\n  fake\r\n"}`, `{"yaml":"password: |\r\n  [REDACTED_SECRET]\r\n"}`},
		{"value on the next line inside JSON", `{"yaml":"password:\n  \"fake\"\n"}`, `{"yaml":"password:\n  \"[REDACTED_SECRET]\"\n"}`},
		{"comparison inside JSON", `{"text":"token == \"fake\""}`, `{"text":"token == \"[REDACTED_SECRET]\""}`},
		{"typed assignment inside JSON", `{"code":"const token: string = \"fake\";"}`, `{"code":"const token: string = \"[REDACTED_SECRET]\";"}`},
		{"value with a bracket inside JSON", `{"yaml":"password: fa(ke\nport: 5432"}`, `{"yaml":"password: [REDACTED_SECRET]\nport: 5432"}`},
		{"quote that never closes inside JSON", `{"env":"TOKEN=\"fake\nHOST=\"db\""}`, `{"env":"TOKEN=\"[REDACTED_SECRET]\nHOST=\"db\""}`},
		{"line break in a value inside JSON", `{"code":"password = \"fa\\nke\""}`, `{"code":"password = \"[REDACTED_SECRET]\""}`},
		{"value before an escaped quote", `{"text":"\"password=fake\""}`, `{"text":"\"password=[REDACTED_SECRET]\""}`},

		{"value with a quote inside", "DB_PASSWORD=fa'ke", "DB_PASSWORD=[REDACTED_SECRET]"},
		{"value with a quote inside JSON", `{"env":"DB_PASSWORD=fa\"ke\nHOST=db"}`, `{"env":"DB_PASSWORD=[REDACTED_SECRET]\nHOST=db"}`},
		{"value with a word in front of a quote", "DB_PASSWORD=no'fake", "DB_PASSWORD=[REDACTED_SECRET]"},
		{"value in quotes with a quote inside", `DB_PASSWORD="fa"ke"`, `DB_PASSWORD="[REDACTED_SECRET]"`},
		{"value in quotes that goes on in a shell", `DB_PASSWORD="fake"fake`, `DB_PASSWORD="[REDACTED_SECRET]"`},
		{"value that goes on, before other text in quotes", `password: 'fa'ke or user 'app'`, `password: '[REDACTED_SECRET]' or user 'app'`},
		{"value that goes on in JSON, before other text in quotes", `"password: \"fa\"ke or user \"app\""`, `"password: \"[REDACTED_SECRET]\" or user \"app\""`},
		{"value that goes on in three quotes", `password = """fa"ke"""`, `password = """[REDACTED_SECRET]"""`},
		{"default that goes on", `password: "${TOKEN:-fa"ke or "app"`, `password: "[REDACTED_SECRET]" or "app"`},
		{"value in quotes with a word in front of a quote", "password: 'no'fake'", "password: '[REDACTED_SECRET]'"},
		{"value that ends like a contraction", "DB_PASSWORD=fakedon't", "DB_PASSWORD=[REDACTED_SECRET]"},
		{"value that starts like a tag", `DB_PASSWORD=<fa"ke`, `DB_PASSWORD=[REDACTED_SECRET]`},
		{"value with a doubled quote", `"DB_PASSWORD=fa""ke","x"`, `"DB_PASSWORD=[REDACTED_SECRET]","x"`},
		{"value with a quote in a shell", `DB_PASSWORD='fa'\''ke'`, `DB_PASSWORD='[REDACTED_SECRET]'`},
		{"value with a quote in a shell, in other quotes", `DB_PASSWORD='fa'"'"'ke'`, `DB_PASSWORD='[REDACTED_SECRET]'`},
		{"words in backticks", "passphrase=`fake fake fake`", "passphrase=`[REDACTED_SECRET]`"},
		{"wide string", `auto password = L"fake";`, `auto password = L"[REDACTED_SECRET]";`},
		{"bytes in JSON", `{"code":"password = b\"fake\"\n"}`, `{"code":"password = b\"[REDACTED_SECRET]\"\n"}`},
		{"value between two strings of a shell", `curl -d '{"password":"'"fake"'"}'`, `curl -d '{"password":"'"[REDACTED_SECRET]"'"}'`},
		{"value between two strings of a shell that goes on", `curl -d '{"password":"'"fa"ke -H "Accept: text/plain"`, `curl -d '{"password":"'"[REDACTED_SECRET] -H "Accept: text/plain"`},
		{"value between two strings of a shell, in JSON", `"curl -d '{\"password\":\"'\"fake\"'\"}'"`, `"curl -d '{\"password\":\"'\"[REDACTED_SECRET]\"'\"}'"`},
		{"text in a command of a shell", "DB_PASSWORD=`echo \"fake\"`", "DB_PASSWORD=`[REDACTED_SECRET]`"},
		{"text in a template", `password: "<%= 'fake' %>"`, `password: "[REDACTED_SECRET]"`},
		{"text between two templates", `password: "<%= a %>fake<%= b %>"`, `password: "[REDACTED_SECRET]"`},
		{"default in a template with a word", `password: "<%= ENV['DB_PASSWORD'] or 'fake' %>"`, `password: "[REDACTED_SECRET]"`},
		{"default in a template", `password: "<%= ENV.fetch('DB_PASSWORD', 'fake') %>"`, `password: "[REDACTED_SECRET]"`},
		{"value in two pairs of quotes", `password: "'fake'"`, `password: "'[REDACTED_SECRET]'"`},
		{"value that goes on after the inner quotes", `password: "'fa'ke"`, `password: "[REDACTED_SECRET]"`},
		{"default in two pairs of quotes", `password: "'${TOKEN:-fake}'"`, `password: "'${TOKEN:-[REDACTED_SECRET]}'"`},
		{"value with a quote and a colon", "DB_PASSWORD=fa'ke:fake", "DB_PASSWORD=[REDACTED_SECRET]"},
		{"value before the next field in quotes", `{password:fake,"user":"x"}`, `{password:[REDACTED_SECRET],"user":"x"}`},
		{"value before another secret in quotes", `[{password:fake},{"password":"fake"}]`, `[{password:[REDACTED_SECRET]},{"password":"[REDACTED_SECRET]"}]`},
		{"reference before a secret in quotes", `[{password:${PASS}},{"password":"fake"}]`, `[{password:${PASS}},{"password":"[REDACTED_SECRET]"}]`},
		{"value before the next attribute", `<a href="?token=fake"data-token="fake">`, `<a href="?token=[REDACTED_SECRET]"data-token="[REDACTED_SECRET]">`},
		{"value in quotes before a tag", `<p>DB_PASSWORD="fake"<br/>HOST=db</p>`, `<p>DB_PASSWORD="[REDACTED_SECRET]"<br/>HOST=db</p>`},
		{"value in quotes before a closing tag", `<code>password='fake'</code>`, `<code>password='[REDACTED_SECRET]'</code>`},
		{"value at the end of an attribute", `<input value="token=fake">text`, `<input value="token=[REDACTED_SECRET]">text`},
		{"value at the end of a string", `log("password=fake".trim())`, `log("password=[REDACTED_SECRET]".trim())`},
		{"text that is not a template in Ansible", "password: !unsafe 'fa%ke'", "password: !unsafe '[REDACTED_SECRET]'"},
		{"text without quotes that is not a template in Ansible", "password: !unsafe fakefake", "password: !unsafe [REDACTED_SECRET]"},
		{"text in quotes that starts like a placeholder", `password: "{fake};"`, `password: "[REDACTED_SECRET]"`},
		{"text in quotes with a number in braces", `password: "{fake2026}"`, `password: "[REDACTED_SECRET]"`},
		{"value in braces in a connection string", "Server=db;Password={fake2026};Encrypt=yes", "Server=db;Password=[REDACTED_SECRET]};Encrypt=yes"},
		{"value between percent signs", "DB_PASSWORD=%fake2026%", "DB_PASSWORD=[REDACTED_SECRET]"},
		{"text in quotes between angle brackets", `password: "<fake2026>"`, `password: "[REDACTED_SECRET]"`},
		{"value in braces at the end of a connection string", `"Server=db;Pwd={fake2026};"`, `"Server=db;Pwd=[REDACTED_SECRET]};"`},
		{"value in braces after a space in a connection string", `"Driver={SQL Server}; Pwd={fake2026}"`, `"Driver={SQL Server}; Pwd=[REDACTED_SECRET]}"`},
		{"value with brackets after a space in a connection string", "Server=db; Password=fa(ke2026); Encrypt=yes", "Server=db; Password=[REDACTED_SECRET]); Encrypt=yes"},
		{"value with brackets between fields with spaces", "dsn := `host=db password=fa(ke2026) sslmode=require`", "dsn := `host=db password=[REDACTED_SECRET]) sslmode=require`"},
		{"value in braces on a line of a connection string", "Server=db;\n  Password={fake2026};\n  Encrypt=yes", "Server=db;\n  Password=[REDACTED_SECRET]};\n  Encrypt=yes"},
		{"value after a variable in a connection string", `$"Server=db;Pwd={pwd}; Token=fa(ke2026);"`, `$"Server=db;Pwd={pwd}; Token=[REDACTED_SECRET]);"`},
		{"value in braces with brackets inside", "Server=db;Password={fa(ke2026)};Encrypt=yes", "Server=db;Password=[REDACTED_SECRET])};Encrypt=yes"},
		{"value in braces that ends like the name of a secret", "Server=db;Password={Fake2026Password};Encrypt=yes", "Server=db;Password=[REDACTED_SECRET]};Encrypt=yes"},
		{"words in braces", "Server=db;Password={fake-fake-fake};Encrypt=yes", "Server=db;Password=[REDACTED_SECRET]};Encrypt=yes"},
		{"words between percent signs", "DB_PASSWORD=%fake-fake-fake%", "DB_PASSWORD=[REDACTED_SECRET]"},
		{"value between dots at the end of a connection string", "Server=db;Password=.fake2026.;", "Server=db;Password=[REDACTED_SECRET];"},
		{"value before the name of another secret", `password="fake"DB_TOKEN = fake`, `password="[REDACTED_SECRET]"DB_TOKEN = [REDACTED_SECRET]`},
		{"value before the name of another secret and a colon", `password="fake"token: fake`, `password="[REDACTED_SECRET]"token: [REDACTED_SECRET]`},
		{"value with a quote and the name of a secret", "DB_PASSWORD=fa'token'ke", "DB_PASSWORD=[REDACTED_SECRET]"},
		{"text in three quotes before a tag", `<td>password="""fake"""</td>`, `<td>password="""[REDACTED_SECRET]"""</td>`},
		{"value that starts with an exclamation mark", "password: !fakefake", "password: [REDACTED_SECRET]"},
		{"text in three quotes", `password = """fake"""`, `password = """[REDACTED_SECRET]"""`},
		{"text in three quotes inside JSON", `{"code":"password = \"\"\"fake\"\"\""}`, `{"code":"password = \"\"\"[REDACTED_SECRET]\"\"\""}`},
		{"text in SQL Server", "ALTER LOGIN app WITH PASSWORD = N'fake'", "ALTER LOGIN app WITH PASSWORD = N'[REDACTED_SECRET]'"},

		{"password of a proxy", `proxy_pass = "fake"`, `proxy_pass = "[REDACTED_SECRET]"`},
		{"argument", "connect(password=fake)", "connect(password=[REDACTED_SECRET])"},
		{"assignment in Go", `password := "fake"`, `password := "[REDACTED_SECRET]"`},
		{"assignment to an index", `os.environ["DB_PASSWORD"] = "fake"`, `os.environ["DB_PASSWORD"] = "[REDACTED_SECRET]"`},
		{"typed assignment in Python", `password: str | None = b"fake"`, `password: str | None = b"[REDACTED_SECRET]"`},
		{"typed assignment in Rust", `const TOKEN: &str = "fake";`, `const TOKEN: &str = "[REDACTED_SECRET]";`},
		{"typed assignment in Kotlin", `var token: String? = "fake"`, `var token: String? = "[REDACTED_SECRET]"`},
		{"array in C", `char password[8] = "fake";`, `char password[8] = "[REDACTED_SECRET]";`},
		{"array in PHP", `'password' => 'fake'`, `'password' => '[REDACTED_SECRET]'`},
		{"template string in JavaScript", "const token = `fake and fake`", "const token = `[REDACTED_SECRET]`"},
		{"comparison", `if (token === "fake") {`, `if (token === "[REDACTED_SECRET]") {`},

		{"default in shell", "password: ${DB_PASSWORD:-fake}", "password: ${DB_PASSWORD:-[REDACTED_SECRET]}"},
		{"default with spaces", "password: ${DB_PASSWORD:-fake and fake}", "password: ${DB_PASSWORD:-[REDACTED_SECRET]}"},
		{"default of a default", `password: "${DB_PASSWORD:-${PGPASSWORD-fake}}"`, `password: "${DB_PASSWORD:-${PGPASSWORD-[REDACTED_SECRET]}}"`},
		{"default before a command", "TOKEN=${TOKEN:-fake};export TOKEN", "TOKEN=${TOKEN:-[REDACTED_SECRET]};export TOKEN"},
		{"default that looks like a call", "password: ${TOKEN:-fake(word)}", "password: ${TOKEN:-[REDACTED_SECRET])}"},
		{"text after a default", "password: ${PREFIX:-fa}ke", "password: [REDACTED_SECRET]"},
		{"two defaults", `password: "${USER:-app},${PASS:-fake}"`, `password: "[REDACTED_SECRET]"`},
		{"default in code", `const token = process.env.TOKEN || "fake"`, `const token = process.env.TOKEN || "[REDACTED_SECRET]"`},
		{"default for null", `const token = process.env.TOKEN ?? "fake"`, `const token = process.env.TOKEN ?? "[REDACTED_SECRET]"`},
		{"default in Helm", `password: {{ .Values.password | default "fake" }}`, `password: {{ .Values.password | default "[REDACTED_SECRET]" }}`},
		{"default in GitHub Actions", `password: ${{secrets.DB_PASSWORD||'fake'}}`, `password: ${{secrets.DB_PASSWORD||'[REDACTED_SECRET]'}}`},
		{"default in Ansible", `password: "{{db_password|d('fake')}}"`, `password: "{{db_password|d('[REDACTED_SECRET]')}}"`},

		{"authorization header", "Authorization: Bearer " + fake, "Authorization: Bearer [REDACTED_SECRET]"},
		{"authorization with a GitHub token", "Authorization: token fake", "Authorization: token [REDACTED_SECRET]"},
		{"authorization in JSON", `{"Authorization": "Bearer fake"}`, `{"Authorization": "Bearer [REDACTED_SECRET]"}`},
		{"authorization in escaped JSON", `{\"Authorization\":\"Basic fake\"}`, `{\"Authorization\":\"Basic [REDACTED_SECRET]\"}`},
		{"bearer without its header", `"Bearer ` + fake + `"`, `"Bearer [REDACTED_SECRET]"`},
		{"bearer after an escaped line break", `see\nBearer ` + fake, `see\nBearer [REDACTED_SECRET]`},
		{"basic without its header", "X-Auth: Basic ZmFrZTpmYWs=", "X-Auth: Basic [REDACTED_SECRET]"},

		{"JSON Web Token", "eyJ" + fake + "." + fake + "." + fake, "[REDACTED_SECRET]"},
		{"GitLab token", "glpat-" + fake, "[REDACTED_SECRET]"},
		{"GitLab token that ends with a hyphen", "glpat-" + strings.Repeat("fake", 4) + "fak- in use", "[REDACTED_SECRET] in use"},
		{"GitHub token", "ghp_" + fake, "[REDACTED_SECRET]"},
		{"GitHub token after an escaped line break", `see\nghp_` + fake, `see\n[REDACTED_SECRET]`},
		{"Slack token", "xoxb-" + fake, "[REDACTED_SECRET]"},
		{"model provider key", "sk-" + fake, "[REDACTED_SECRET]"},
		{"AWS key id", "AKIA" + strings.Repeat("FAKE", 4), "[REDACTED_SECRET]"},
		{"AWS temporary key id", "ASIA" + strings.Repeat("FAKE", 4), "[REDACTED_SECRET]"},

		{"password in a web URL", "https://user:" + fake + "@example.com/app", "https://[REDACTED_CREDENTIALS]@example.com/app"},
		{"password in a database URL", "postgres://user:" + fake + "@db/app", "postgres://[REDACTED_CREDENTIALS]@db/app"},
		{"password with an at sign", "postgres://user:fa@ke@db/app", "postgres://[REDACTED_CREDENTIALS]@db/app"},
		{"password with an apostrophe", "postgres://user:fa'ke@db/app", "postgres://[REDACTED_CREDENTIALS]@db/app"},
		{"password in an escaped URL", `"postgres:\/\/user:fa\u0026ke@db\/app"`, `"postgres:\/\/[REDACTED_CREDENTIALS]@db\/app"`},
		{"password of a Windows user", `http://ACME\user:fake@proxy:8080`, `http://[REDACTED_CREDENTIALS]@proxy:8080`},
		{"password without a user", "redis://:fake@cache:6379", "redis://[REDACTED_CREDENTIALS]@cache:6379"},
		{"token as the user of a web URL", "git+https://" + fake + "@git/app.git", "git+https://[REDACTED_CREDENTIALS]@git/app.git"},
		{"token as the user with no password", "https://" + fake + ":@api/v1", "https://[REDACTED_CREDENTIALS]@api/v1"},

		{"private key", keyBegin + "\n" + keyLine + "\nfake2026\n" + keyEnd, "[REDACTED_PRIVATE_KEY]"},
		{"private key in a JSON file", `{"private_key":"` + keyBegin + `\n` + keyLine + `\n` + keyEnd + `\n"}`, `{"private_key":"[REDACTED_PRIVATE_KEY]\n"}`},
		{"private key of PGP", "-----BEGIN PGP PRIVATE " + "KEY BLOCK-----\n\n" + keyLine + "\n" + keyLine + "\nfake2026\n=fake\n-----END PGP PRIVATE " + "KEY BLOCK-----", "[REDACTED_PRIVATE_KEY]"},
		{"private key cut off in a diff", "-" + keyBegin + "\n-" + keyLine + "\n-" + keyLine + "\n context", "-[REDACTED_PRIVATE_KEY]\n context"},
		{"private key cut off in JSON", keyBegin + `\n` + keyLine + `\n` + keyLine, "[REDACTED_PRIVATE_KEY]"},
		{"encrypted private key cut off", keyBegin + "\nProc-Type: 4,ENCRYPTED\nDEK-Info: AES-256-CBC,00FAKE\n\n" + keyLine + "\n" + keyLine, "[REDACTED_PRIVATE_KEY]"},
		{"private key without its start", "a\n" + keyLine + "\nfake2026\n" + keyEnd, "a\n[REDACTED_PRIVATE_KEY]"},
		{"private key around code", "# " + keyBegin + "\nrun(admin)\n" + keyLine + "\n# " + keyEnd, "# " + keyBegin + "\nrun(admin)\n[REDACTED_PRIVATE_KEY]\n# " + keyEnd},

		{"option", "app --db-password fake --port 5432", "app --db-password [REDACTED_SECRET] --port 5432"},
		{"option with quotes", `app --token "fake" --org acme`, `app --token "[REDACTED_SECRET]" --org acme`},
		{"option in a list", `["app", "--password", "fake"]`, `["app", "--password", "[REDACTED_SECRET]"]`},
		{"option in a list of YAML", "- --password\n- fake", "- --password\n- [REDACTED_SECRET]"},
		{"option on two lines", "app --password \\\n  fake", "app --password \\\n  [REDACTED_SECRET]"},
		{"option inside JSON", `{"run":"app --password fake\nls"}`, `{"run":"app --password [REDACTED_SECRET]\nls"}`},
		{"login of Docker", "docker login -u app -p fake registry", "docker login -u app -p [REDACTED_SECRET] registry"},
		{"password of sshpass", "sshpass " + "-p 'fake' ssh app@host", "sshpass " + "-p '[REDACTED_SECRET]' ssh app@host"},
		{"password of MySQL", "mysql -u root -pfake app", "mysql -u root -p[REDACTED_SECRET] app"},
		{"password of Redis", "redis-cli -h cache -a fake ping", "redis-cli -h cache -a [REDACTED_SECRET] ping"},
		{"user and password of a request", `cu` + `rl -sSfu "app:fake" https://example.com`, `cu` + `rl -sSfu "app:[REDACTED_SECRET]" https://example.com`},
		{"two users in one request", `cu` + `rl -H "Cookie: a=fake" -b "b=fake" -u app:fake --proxy-user app:fake https://example.com`,
			`cu` + `rl -H "Cookie: a=[REDACTED_SECRET]" -b "b=[REDACTED_SECRET]" -u app:[REDACTED_SECRET] --proxy-user app:[REDACTED_SECRET] https://example.com`},
		{"many passwords in one command", "mysql" + strings.Repeat(" -pfake", 9), "mysql" + strings.Repeat(" -p[REDACTED_SECRET]", 9)},
		{"variable with a space", "ENV DB_PASSWORD fake", "ENV DB_PASSWORD [REDACTED_SECRET]"},
		{"variable with a space inside JSON", `{"file":"FROM x\nENV DB_PASSWORD fake\nUSER app"}`, `{"file":"FROM x\nENV DB_PASSWORD [REDACTED_SECRET]\nUSER app"}`},
		{"setting of a tool", "aws configure set aws_secret_access_key fake", "aws configure set aws_secret_access_key [REDACTED_SECRET]"},
		{"netrc", "machine example.com login app password fake", "machine example.com login app password [REDACTED_SECRET]"},
		{"SQL", "CREATE USER app WITH PASSWORD 'fake';", "CREATE USER app WITH PASSWORD '[REDACTED_SECRET]';"},
		{"SQL of Oracle", `create user app identified by "fake";`, `create user app identified by "[REDACTED_SECRET]";`},
		{"PowerShell", `ConvertTo-SecureString "fake" -AsPlainText -Force`, `ConvertTo-SecureString "[REDACTED_SECRET]" -AsPlainText -Force`},
		{"setter", `user.setPassword("fake");`, `user.setPassword("[REDACTED_SECRET]");`},
		{"builder", `builder.username("sa").password("fake").build()`, `builder.username("sa").password("[REDACTED_SECRET]").build()`},
		{"XML", "<password>fake</password>", "<password>[REDACTED_SECRET]</password>"},
		{"fallback in a template", `password = "${System.getenv('DB_PASSWORD') ?: 'fake'}"`, `password = "[REDACTED_SECRET]"`},
		{"call in a template", `password = "${Crypto.decrypt('fake')}"`, `password = "[REDACTED_SECRET]"`},
		{"XML on lines of its own", "<password>\n  fake\n</password>", "<password>\n  [REDACTED_SECRET]\n</password>"},
		{"XML inside JSON", `{"xml":"\u003cpassword\u003efake\u003c/password\u003e"}`, `{"xml":"\u003cpassword\u003e[REDACTED_SECRET]\u003c/password\u003e"}`},
		{"property list", "<key>apiToken</key>\n<string>fake</string>", "<key>apiToken</key>\n<string>[REDACTED_SECRET]</string>"},
		{"resource of Android", `<string name="api_key">fake2026</string>`, `<string name="api_key">[REDACTED_SECRET]</string>`},
		{"short name", `{user: "app", pass: "fake2026"}`, `{user: "app", pass: "[REDACTED_SECRET]"}`},
		{"short name in a setting", "user=app,pass=fake2026", "user=app,pass=[REDACTED_SECRET]"},
		{"credentials", `credentials = "app:fake2026"`, `credentials = "[REDACTED_SECRET]"`},

		{"authorization with another scheme", "Authorization: ApiKey fake", "Authorization: ApiKey [REDACTED_SECRET]"},
		{"authorization with an unknown scheme", "Authorization: Acme-Key " + fake + "2026", "Authorization: Acme-Key [REDACTED_SECRET]"},
		{"authorization with a parameter", `Authorization: Token token="fake"`, `Authorization: Token token="[REDACTED_SECRET]"`},
		{"authorization in a call", `h.Set("Authorization", "Bearer fake")`, `h.Set("Authorization", "Bearer [REDACTED_SECRET]")`},
		{"cookie", "Cookie: theme=fake; session=fake", "Cookie: theme=[REDACTED_SECRET]; session=[REDACTED_SECRET]"},
		{"cookie with attributes", "Set-Cookie: session=fake; Path=/; HttpOnly", "Set-Cookie: session=[REDACTED_SECRET]; Path=/; HttpOnly"},
		{"cookie of curl", `curl -b "session=fake" https://example.com`, `curl -b "session=[REDACTED_SECRET]" https://example.com`},
		{"Stripe key", "sk_" + "live_" + fake, "[REDACTED_SECRET]"},
		{"Stripe webhook secret", "whsec" + "_" + fake, "[REDACTED_SECRET]"},
		{"HCP Terraform token", "fakefakefakefa.atlas" + "v1." + keyLine, "[REDACTED_SECRET]"},
		{"Slack webhook", "https://hooks.slack.com/" + "services/TFAKE/BFAKE/" + fake, "https://hooks.slack.com/services/[REDACTED_SECRET]"},
		{"Discord webhook", "https://discord.com/api/" + "webhooks/1234/" + fake, "https://discord.com/api/webhooks/[REDACTED_SECRET]"},

		{"doubled quotes", `1,"{""user"":""app"",""password"":""fake""}"`, `1,"{""user"":""app"",""password"":""[REDACTED_SECRET]""}"`},
		{"doubled quotes in SQL", "EXEC('ALTER LOGIN app WITH PASSWORD = N''fake''')", "EXEC('ALTER LOGIN app WITH PASSWORD = N''[REDACTED_SECRET]''')"},
		{"doubled quotes in Visual Basic", `"PASSWORD=""fake"""`, `"PASSWORD=""[REDACTED_SECRET]"""`},
		{"doubled quotes without an end", `DB_PASSWORD=""fake`, `DB_PASSWORD=""[REDACTED_SECRET]`},
		{"doubled quotes inside JSON", `{"csv":"\"\"password\"\":\"\"fake\"\""}`, `{"csv":"\"\"password\"\":\"\"[REDACTED_SECRET]\"\""}`},

		{"value in braces in a Dockerfile", "ENV password={fake2026}", "ENV password=[REDACTED_SECRET]}"},
		{"value in braces behind an option", "docker run -e password={fake2026} app", "docker run -e password=[REDACTED_SECRET]} app"},
		{"value with brackets in a list", "- db_password=fa(ke2026)", "- db_password=[REDACTED_SECRET])"},
		{"value in braces with spaces around the sign", "Server = db; Password = {fake2026}; Encrypt = yes", "Server = db; Password = [REDACTED_SECRET]}; Encrypt = yes"},
		{"email address", "jane.doe@example.com owns it", "[REDACTED_EMAIL] owns it"},
		{"email address after an escaped line break", `owner:\njane@example.com`, `owner:\n[REDACTED_EMAIL]`},
	} {
		t.Run(tc.name, func(t *testing.T) {
			got := Redact(tc.input)
			if got != tc.want {
				t.Fatalf("Redact(%q)\n got %q\nwant %q", tc.input, got, tc.want)
			}
			if again := Redact(got); again != got {
				t.Fatalf("second call changed %q to %q", got, again)
			}
		})
	}
}

// The control plane redacts the text again, and a quote has to match on both sides.
func FuzzRedactAgainChangesNothing(f *testing.F) {
	// The marker inside the value ends the reference to $TOKEN, which makes the whole value a secret.
	f.Add("password:$TOKEN:fake")
	f.Add(`"TOKEN=${TOKEN:-}"`)
	f.Add("password: Fake(2026)")
	f.Add(`{"yaml":"password:\n  \"fake\"\n"}`)
	f.Add("https://user:fake@example.com")
	// A marker is complete, and a quote in front of it is closed. Otherwise every call would hide one more piece.
	f.Add(`DB_PASSWORD=fa?"fa?"fa?"fa?"fa?"fa?"fa?"fa?"`)
	f.Add(`password: 'fa'b'' c'b'' c'b'' c'b'' c'b'' c'b'' c'b'' c'b'' c'`)
	f.Add(`password: \"fa"ke b\"fa"ke b\"fa"ke b\"fa"ke b\"fa"ke b\"fa"ke b\"fa"ke b\"`)
	f.Add(`app --password "fake" && curl ` + `-u app:fake https://example.com`)
	f.Add("Cookie: session=fake; Path=/\nAuthorization: ApiKey fake")
	f.Add(`""password"":""fake"",<password>fake</password>`)
	f.Add("-----BEGIN PRIVATE " + "KEY-----\n" + strings.Repeat("fake", 16) + "\nrun()\n-----END PRIVATE " + "KEY-----")
	f.Fuzz(func(t *testing.T, text string) {
		got := Redact(text)
		if again := Redact(got); again != got {
			t.Fatalf("second call changed %q to %q", got, again)
		}
	})
}

func TestRedactKeepsWhatTheModelHasToJudge(t *testing.T) {
	for name, lines := range map[string][]string{
		"prose": {
			"Use the password reset link we sent you.",
			"The token bucket refills every second.",
			"Token bucket: 100 requests per second",
			"Something went wrong on our side, error 5031. Try again later.",
			"Basic responsibilities of the on-call engineer",
			"Send a bearer token, not a cookie.",
			"Rotate the token: the old one stays valid for an hour.",
			"Password: it's in the vault.",
			"Token: don't log it.",
			"Token: don’t log it.",
			"Password: you'll find it in the vault.",
			"API key:\n  Copy it from the console.",
			"Token:\n  issue#12 has the steps.",
			"All tests pass: unit, lint",
			"Use the --password option to log in.",
			"Using --password via the CLI is insecure.",
			"  --password string   Password for the database",
			"authentication, authorization, token management",
			"A value is identified by `code: 'ERR_INVALID'`.",
		},
		"options and commands": {
			"app --password PASSWORD --token <token>",
			"docker login --password-stdin registry",
			`docker login -u app -p "$PASS" registry`,
			"app --ask-password now",
			`args = ["--password", "--port"]`,
			`@click.option("--api-key", "api_key", envvar="API_KEY")`,
			`app --token "${TOKEN}" --org acme`,
			"mysql -u root -p app",
			"go test -bench=BenchmarkRedact && go build -buildmode=c-shared",
			`curl -u "$USER:$PASS" https://example.com`,
			"docker run -p 8080:80 -u 1000:1000 app",
			"ENV DB_PASSWORD $PASS",
		},
		"calls and XML": {
			"user.setPassword(form.getPassword());",
			`vault.secret("db-password")`,
			`builder.withSecret("db")`,
			`client.token("name")`,
			`prompt.password("Enter your password")`,
			`setToken("token", value)`,
			"<password>${db.password}</password>",
			"<Token>{value}</Token>",
			"<password>\n  set -e\n  run admin\n</password>",
			`<string name="forgot_password">Forgot password?</string>`,
			`variable "db_password" {`,
		},
		"headers": {
			`authorization = "AWS_IAM"`,
			"authorization: RBAC with 3 roles",
			"headers['Authorization'] = `Basic ${Buffer.from(auth).toString('base64')}`",
			"cookie: { maxAge: 60000, httpOnly: true }",
			"Set-Cookie: session=${id}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=3600",
		},
		"names with other meanings": {
			`credentials: "include"`,
			"credentials = flow.step2_exchange(code)",
			"pass=12 fail=0",
			"pass: isSubset$1(expected, received),",
			`compass = "north12345"`,
			"const password = {minLength:8};",
		},
		"empty text": {
			`{password:"",user:""}`,
			`{"password": "", "token": ""}`,
			`token=""id="x"`,
		},
		"code between the markers of a key": {
			`("-----BEGIN RSA PRIVATE ` + `KEY-----", "-----END RSA PRIVATE ` + `KEY-----")`,
			"# -----BEGIN PRIVATE " + "KEY-----\nallow(admin)\n# -----END PRIVATE " + "KEY-----",
		},
		"settings that are not secrets": {
			"max_tokens: 4096",
			"automountServiceAccountToken: false",
			"manage_master_user_password = true",
			"permissions:\n  id-token: write",
			"ENV PASSWORD_MIN_LENGTH=12",
			"minSecret = 32",
			"first_pass = true",
			"proxy_pass: http://web:80",
			"private_key: ./server.pem",
			"private_key: /run/secrets/key",
			"private_key: ~/.ssh/id_rsa",
			`"after_sensitive":{"password":true,"token":null}`,
			`"password": {"type": "string", "minLength": 12}`,
			`"jsonwebtoken": "^9.0.2-rc.1"`,
			`'password' => 'required|min:12'`,
			"password: ********",
			"password: <your password here>",
			`"password": "<set-in-the-console>"`,
			`"password": "< 32 random characters >"`,
			`"password": "<your-32-character-password>"`,
			`"password": "<db1.password>"`,
			"password: <vault.db.value>",
			"DB_PASSWORD=<CHANGE_ME>",
			"<b>Password:</b> ask the administrator",
			"<h2>Password:</h2>",
			// The end of a text that stands between tags, as in the prompt.
			"password:\n</evaluated_artifact>",
			"password=\nhost=localhost",
			"  TOKEN=\n  DEBUG=true",
		},
		// A reference to a secret is what a check for hard-coded credentials wants to see.
		"references in shell and settings": {
			"DB_PASSWORD=${DB_PASSWORD}",
			"DB_PASSWORD=${DB_PASSWORD}; export DB_PASSWORD",
			"set PGPASSWORD=%DB1_PASSWORD%",
			"DB_PASSWORD=${DB_PASSWORD:?set DB_PASSWORD}",
			"postgres://app:${DB_PASSWORD:?set DB_PASSWORD}@db/app",
			`curl ${TOKEN:+-H "Authorization: Bearer $TOKEN"}`,
			`TOKEN="${TOKEN:-}"`,
			`- "TOKEN=${TOKEN:-}"`,
			"TOKEN=${TOKEN:-$(cat /run/secrets/token)}",
			"Authorization: Bearer ${TOKEN:-}",
			`API_KEY="$key"`,
			"PGPASSWORD=$db_pass psql",
			"export TOKEN=$CI_TOKEN",
			"TOKEN=$(cat /run/secrets/token)",
			"TOKEN=`cat /run/secrets/token`",
			"set TOKEN=%CI_TOKEN%",
			"DB_PASSWORD=op://prod/db/password",
			"password = %(ENV_DB_PASSWORD)s",
			"password: ${ssm:/prod/db/password}",
			"password: !Ref DBPassword",
			"password: !vault |",
			"password: !reference [.db, password]",
			"DB_PASSWORD: !reset null",
			// Home Assistant and other tools with tags of their own.
			"password: !secret db_password",
			"password: !env_var DB_PASSWORD",
			"password: !ENV ${DB_PASSWORD}",
			"password: !include db_password.yaml",
			"password: !input db_password",
			"password: !file db_password.txt",
			`password: !unsafe "{{ db_password }}"`,
			`password: "'{{ db_password }}'"`,
			// A shell ends the string in front of a variable.
			`curl -d '{"password":"'$DB_PASSWORD'"}'`,
			`curl -d '{"password":"'"$DB_PASSWORD"'","user":"app"}'`,
			`curl -d '{"password":"'"$(cat /run/secrets/db)"'"}'`,
			`curl -d '{"password":"'${{ secrets.DB_PASSWORD }}'"}'`,
			`{"run":"curl -d '{\"password\":\"'\"$DB_PASSWORD\"'\"}'"}`,
			"$body = \"{`\"password`\":`\"$password`\"}\"",
			`DB_PASSWORD="${PREFIX}"${SUFFIX}`,
			`DB_PASSWORD="$PREFIX"$SUFFIX`,
			`"Resource": "arn:aws:secretsmanager:eu-west-1:123456789012:secret:db-*"`,
			"Authorization: Bearer $TOKEN",
			"Authorization: Bearer <token>",
			"Authorization: Bearer {{token}}",
			"postgres://app:${DB_PASSWORD}@db/app",
			"https://x-access-token:$TOKEN@github.com/acme/app.git",
			"https://x-access-token:${TOKEN}@github.com/acme/app.git",
		},
		"references in Kubernetes": {
			"- name: tls\n  secret:\n    secretName: tls-cert",
			`"secret":{"secretName":"tls-cert"}`,
			"password:\n  valueFrom:\n    secretKeyRef:\n      name: db",
			"existingSecret: db-credentials",
			`{"tlsSecret":"tls-cert"}`,
			`{"caSecret":"tls-cert"}`,
			"existingSecretKey: admin-password",
			`["--set", "auth.existingSecret=db-credentials"]`,
			`{"values":["auth:\n  existingSecret: \"db-credentials\"\n"]}`,
			"imagePullSecret: 'registry'",
			"- secretKey: token\n  remoteRef:\n    key: prod/db",
			"password: ${{ secrets.DB_PASSWORD }}",
			`password: "{{ .Values.db.password }}"`,
		},
		"references in CloudFormation": {
			"MasterUserPassword: !GetAtt Secret.Value",
			"MasterUserPassword: !ImportValue DBPassword",
			"MasterUserPassword: !FindInMap [Passwords, !Ref Stage, Name]",
			`MasterUserPassword: !If [HasPassword, !Ref DBPassword, !Ref "AWS::NoValue"]`,
			`MasterUserPassword: !Select [1, !Split [":", !Ref Login]]`,
			`DBPassword: !Split [":", !Ref Login]`,
			"DBPassword: !Transform {Name: Secrets, Parameters: {Key: db}}",
			"UserToken: !Base64 {Ref: Token}",
			"MasterUserPassword: '{{resolve:secretsmanager:MySecret:SecretString:password}}'",
			"MasterUserPassword: !Sub '{{resolve:secretsmanager:${Env}/db-password:SecretString:password}}'",
			"MasterUserPassword: !Join ['', ['{{resolve:secretsmanager:', !Ref DBSecret, ':SecretString:password}}']]",
			`HasPassword: !Not [!Equals [!Ref DBPassword, ""]]`,
			`CreateSecret: !Equals [!Ref CreateSecret, "true"]`,
			"HasSecret: !And [!Condition HasPassword, !Condition HasToken]",
			"HasToken: !Or\n  - !Condition HasPassword",
			"HasApiKey: !Condition HasToken",
		},
		"references in Terraform": {
			"master_password = var.db_password",
			"master_password = each.value",
			"master_password = aws_ssm_parameter.db.value",
			"password = random_password.master.result",
			`password = "${random_password.master.result}"`,
			`password = "${data.vault_generic_secret.db.data["password"]}"`,
			`existing_secret = "db-credentials"`,
		},
		"Go": {
			`password := os.Getenv("DB_PASSWORD")`,
			"if token == nil || token != previous {",
			"for _, secret := range secrets {",
			"cfg := Config{Token: t}",
			"cfg := Config{Password: password}",
			"token := parse(&raw)",
			"cfg := Config{Token: []byte(raw)}",
			"token := make([]byte, size)",
			`t.Errorf("no token: %d", code)`,
			`errors.New("mint a token: empty answer")`,
			`t.Errorf("no token: status %d", code)`,
			`t.Errorf("the log holds the token:\n%s", log)`,
			`t.Errorf("bad token: status=%d", code)`,
			`t.Errorf("token = %+v", token)`,
			`t.Errorf("token: got %q, want %q", got, want)`,
			`fmt.Sprintf("postgres://%s:%s@%s/app", user, password, host)`,
			`query := "user=" + user + "&password=" + password + "&db=" + db`,
			`query := "user="+user+"&password="+url.QueryEscape(password)+"&db="+db`,
			`if !strings.HasPrefix(log, "pwd=") || !strings.HasPrefix(name, "check-") {`,
			`"WWW-Authenticate: Bearer resource_metadata=" + url`,
		},
		"JavaScript": {
			"function login(user: string, password: string): Promise<void>",
			`privateKey: Result<T["privateKey"]>;`,
			"const token = await getToken(user);",
			"const token = user?.token;",
			"const url = `/v1/items?token=${encodeURIComponent(token)}`;",
			"start({ password: PASSWORD })",
			"password: z.string().min(12),",
			"case TOKEN:\n    break;",
			"const token = req.headers.authorization;",
			"const TOKEN = /^[a-z0-9]{43}$/;",
			"this.password = password;",
			"html = `<input type=\"password\" value=\"${value}\"${attributes}>`;",
			`body = '{"token":"' + token + '"}'`,
			`html += "Password: "+user.password+"<br>";`,
			"<Login user={user} password={value1} />",
			`<Login user="app" password={value1} />`,
			"<Login user='app' password={value1} />",
			"<Login onChange={e=> token=next(e)} />",
			"const save = e=> token=next(e);",
			"if (row=next(rows)) token=first(row);",
		},
		"Python": {
			"client = Client(token=token, password=settings.PASSWORD)",
			`token = os.environ["TOKEN"]`,
			`TOKEN=os.environ["TOKEN"]`,
			"client = Client(token=get_token(user))",
			"password=args.password,",
			"client = Client(\n    token=get_token(user),\n    password=args.password\n)",
			`"token = os.environ[\"TOKEN\"]\n",`,
			"if token:\n    return",
			"if not user[\"token\"]:\n    raise",
			"password = fetch(\n    'prod/db',\n)",
			"token = b64decode(raw)",
			`{"code":"token = b64decode(raw)\nprint(1)"}`,
			"token = sha256(raw).hexdigest()",
			`f"postgres://{user}:{password}@{host}/app"`,
			`f'<a href="/reset?token={token}"{attributes}>'`,
			`f"Login(token={self.token})"`,
			`f"https://example.com/?token={self.value}"`,
			`f"Server={self.app_db01.host};Password={self.app_db01.password}"`,
			`f"Server={host};PWD={quote_plus(self.db_password)}"`,
			`f"dbname=app user=app password={credentials[0]} host=db"`,
			`"dbname=app user=app password={conf[password]}".format(conf=conf)`,
			"connect(host, port=5432, password=decrypt(raw))",
			"client=Client(token=next(raw))",
			"if port==5432: password=decrypt(raw)",
			"timeout=5\n    token=next(raw)",
			`{"code":"timeout=5\\n    token=next(raw)\\n"}`,
		},
		"Rust": {
			"fn login(password: &str) -> bool {",
			"let token: Option<String> = None;",
			"let ident = Token::new(input);",
			"Token::Eof => break,",
			`let password = env!("DB_PASSWORD");`,
			"let password = Settings::PASSWORD;",
		},
		"C++, C#, PHP, Ruby and SQL": {
			`$"Server={server};Password={password};"`,
			`$"Server={server}; Password={GetPassword()};"`,
			`$"Server={server};Password={vault.Get(name).Value.Trim()};"`,
			"auto token=Token{raw};",
			`string.Format("Server={0};Password={1};", host, password)`,
			`"https://example.com/?token={$token}"`,
			`"mysql:host={$host};password={$db->password}"`,
			`"mysql:host={$app->db1->host};password={$app->db1->password}"`,
			`"mysql:host=db;password={$this->config()->db_password}"`,
			`"https://example.com/?token={$row->value}"`,
			`"https://example.com/?token=#{token}"`,
			`password: "<%= ENV['DB_PASSWORD'] %>"`,
			`password: "<%= Rails.application.credentials.db[:password] %>"`,
			`<input type="hidden" name="token" value="<?= $value ?>">`,
			`<input type="hidden" name="token" value="<?php echo htmlspecialchars($value); ?>">`,
			"$password = $this->password;",
			"$password=getPassword($user);",
			"$user=$token=next($id);",
			"password: params[:password],",
			"SELECT id FROM users WHERE token = $1",
			"SELECT id FROM users WHERE\nid=1 AND token=sha2(name)",
			"UPDATE users SET password = ? WHERE id = ?",
			`echo 'Token: '.$token.'<br>';`,
		},
		"links": {
			`{"homepage":"https://example.com","owner":"team:core","contact":"@core"}`,
			`{"env":"URL=https://example.com\nOWNER=@core"}`,
			`{"env":"URL=https://example.com:8443\nOWNER=@core"}`,
			"https://example.com:8443/docs/@scope/package",
			"ssh://deploy@gitlab/acme/app.git",
			"https://git@gitlab/acme/app.git",
			"oci://registry/app@sha256:0123456789abcdef",
		},
	} {
		t.Run(name, func(t *testing.T) {
			for _, text := range lines {
				if got := Redact(text); got != text {
					t.Errorf("Redact(%q)\n got %q", text, got)
				}
			}
		})
	}
}

// Without maxNestedValue the time grows with the square of the size, because every name or default starts a value that
// reaches the end.
func TestRedactStaysFastOnHostileInput(t *testing.T) {
	for _, unit := range []string{"token={{", "token=a(", "password: ${"} {
		Redact(strings.Repeat(unit, 512<<10/len(unit)))
	}
	for _, unit := range []string{"token=!a'b", "pass=ab12cd,", `credentials="a1`, "curl -u ", "docker login ", "mysql -px ", "mysql ", "-----BEGIN PRIVATE " + "KEY-----"} {
		Redact(strings.Repeat(unit, 128<<10/len(unit)))
	}
	Redact("password: " + strings.Repeat("${A:-", 100_000))
}
