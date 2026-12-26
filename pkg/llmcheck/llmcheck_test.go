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
	raw := "owner=alice@example.com\nAuthorization: Bearer ipsocli_1234567890abcdefghij\napi_key = \"supersecretvalue123\"\n-----BEGIN EC PRIVATE KEY-----\nabc\n-----END EC PRIVATE KEY-----"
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

		{"private key", keyBegin + "\nfake\n" + keyEnd, "[REDACTED_PRIVATE_KEY]"},
		{"private key in a JSON file", `{"private_key":"` + keyBegin + `\nfake\n` + keyEnd + `\n"}`, `{"private_key":"[REDACTED_PRIVATE_KEY]\n"}`},
		{"private key of PGP", "-----BEGIN PGP PRIVATE " + "KEY BLOCK-----\nfake\n-----END PGP PRIVATE " + "KEY BLOCK-----", "[REDACTED_PRIVATE_KEY]"},
		{"private key cut off in a diff", "-" + keyBegin + "\n-" + fake + "\n-" + fake + "\n context", "-[REDACTED_PRIVATE_KEY]\n context"},
		{"private key cut off in JSON", keyBegin + `\n` + fake + `\n` + fake, "[REDACTED_PRIVATE_KEY]"},
		{"encrypted private key cut off", keyBegin + "\nProc-Type: 4,ENCRYPTED\nDEK-Info: AES-256-CBC,00FAKE\n\n" + fake + "\n" + fake, "[REDACTED_PRIVATE_KEY]"},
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
			"API key:\n  Copy it from the console.",
			"All tests pass: unit, lint",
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
			"<b>Password:</b> ask the administrator",
			// The end of a text that stands between tags, as in the prompt.
			"password:\n</evaluated_artifact>",
			"password=\nhost=localhost",
			"  TOKEN=\n  DEBUG=true",
		},
		// A reference to a secret is what a check for hard-coded credentials wants to see.
		"references in shell and settings": {
			"DB_PASSWORD=${DB_PASSWORD}",
			"DB_PASSWORD=${DB_PASSWORD}; export DB_PASSWORD",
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
			"set TOKEN=%CI_TOKEN%",
			"DB_PASSWORD=op://prod/db/password",
			"password = %(ENV_DB_PASSWORD)s",
			"password: ${ssm:/prod/db/password}",
			"password: !Ref DBPassword",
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
			`body = '{"token":"' + token + '"}'`,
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
		},
		"Rust": {
			"fn login(password: &str) -> bool {",
			"let token: Option<String> = None;",
			"let ident = Token::new(input);",
			"Token::Eof => break,",
			`let password = env!("DB_PASSWORD");`,
			"let password = Settings::PASSWORD;",
		},
		"PHP, Ruby and SQL": {
			"$password = $this->password;",
			"$password=getPassword($user);",
			"password: params[:password],",
			"SELECT id FROM users WHERE token = $1",
			"UPDATE users SET password = ? WHERE id = ?",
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
	Redact("password: " + strings.Repeat("${A:-", 100_000))
}
