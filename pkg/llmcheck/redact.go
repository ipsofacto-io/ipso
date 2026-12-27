package llmcheck

import (
	"encoding/base64"
	"regexp"
	"slices"
	"strings"
	"unicode"
	"unicode/utf8"
)

const (
	redactedSecret      = "[REDACTED_SECRET]"
	redactedPrivateKey  = "[REDACTED_PRIVATE_KEY]"
	redactedCredentials = "[REDACTED_CREDENTIALS]"
	redactedEmail       = "[REDACTED_EMAIL]"
)

// wordStart is \b for text inside JSON too, where a word can follow an escaped line break.
const wordStart = `(?:\\[nrt]|\b)`

// The parts of a private key.
const (
	keyBegin = `-----BEGIN [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----`
	keyEnd   = `-----END [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----`
	// JSON can escape a slash, a plus and an equals sign.
	keyChar = `(?:[A-Za-z0-9+/]|\\+/|\\+u00(?:2[Bb]|3[Dd]))`
	// A line of a key has 64 characters or more, only its last line is shorter. No line of code has 40 of them in a row.
	keyLine  = keyChar + `{40,}={0,2}`
	shortKey = keyChar + `{1,39}={0,2}`
	// An encrypted key has headers in front: Proc-Type: 4,ENCRYPTED. So has a key of PGP.
	keyHeader = `(?:Proc-Type|DEK-Info|Version|Comment):[^\n"'\x60\\]*`
	// keyBreak is what stands between two lines of a key, also in a diff and inside JSON.
	keyBreak = `(?:\s|\\+[nr]|[+>-])*`
)

// These patterns recognize a secret by its own shape.
var (
	keyPattern = regexp.MustCompile(`(` + keyBegin + `)((?s:.*?))(` + keyEnd + `)`)
	// A diff or a cut text can hold the start of a key without its end, or the end without its start.
	cutKeyPattern = regexp.MustCompile(keyBegin + `(?:` + keyBreak + keyHeader + `)*(?:` +
		keyBreak + keyLine + `(?:` + keyBreak + keyChar + `{20,}={0,2})*(?:(` + keyBreak + `)(` + shortKey + `)(["']|$))?|` + keyBreak + shortKey + `$)`)
	keyRestPattern = regexp.MustCompile(`(^|[^A-Za-z0-9+/])(?:` + keyLine + keyBreak + `)+(?:` + shortKey + keyBreak + `)?(?:=[A-Za-z0-9+/]{4}` + keyBreak + `)?` + keyEnd)

	keyLinePattern   = regexp.MustCompile(`(?:\\+[nrt])?(` + keyLine + `)`)
	shortKeyPattern  = regexp.MustCompile(`^(` + shortKey + `)(?:$|[\s"'\x60<&,]|\\+[nrt\s"'\x60])`)
	plainWordPattern = regexp.MustCompile(`^(?:[a-z/]+|[A-Z][a-z]+|[A-Z]+)$`)
	// keyFramePattern is what surrounds the data of a key and does not have to stay.
	keyFramePattern = regexp.MustCompile(`^(?:\s|\\+[nrt]?|["'\x60,+>#-]|&#(?:10|13|x[aAdD]);|<br ?/?>|\[REDACTED_PRIVATE_KEY\]|` + keyHeader + `|=[A-Za-z0-9+/]{4}\b)*$`)
	digitPattern    = regexp.MustCompile(`\d`)

	// The header in a request, in an object or in a call: "Authorization", "Bearer fake".
	authHeader        = `(?i)(authorization(?:\\*["'\x60]?\]?\s*[:=]\s*\\*["'\x60]?|\\*["'\x60]\s*,\s*\\*["'\x60])`
	authHeaderPattern = regexp.MustCompile(authHeader + `(?:bearer|basic|token|api-?key|key|digest|negotiate|ntlm|oauth|ssws|bot|splunk|genie-?key|shared-?key(?:lite)?)\s+)([^\s"'\x60\\,;]+)`)
	// Any other scheme: the text behind it has to look like a token.
	otherAuthPattern = regexp.MustCompile(authHeader + `[a-z][\w-]*\s+)([\w.~+/=:-]{16,})`)
	// The name in Token token="fake". namedSecretPattern finds the value behind it.
	parameterPattern = regexp.MustCompile(`^[a-z_]+=$`)
	// A call in a template, up to its first quote: Basic ${Buffer.from(auth).toString('base64')}.
	headerCallPattern = regexp.MustCompile(`^\$\{[A-Z]\w*\.[^{}:|?]*\($`)
	// Every value of a cookie, but not its attributes.
	cookiePattern      = regexp.MustCompile(`(?i)(?:\bcookie\\*["'\x60]?\]?\s*[:=]\s*|\bcookie\\*["'\x60]\s*,\s*|\s(?:-b(?: |\\*["'])|--cookie[ =]))\\*["'\x60]?[\w.%-]+=[^\s"'\x60\\;]+(?:; ?[\w.%-]+(?:=[^"'\x60\\;\n]*)?)*`)
	cookieValuePattern = regexp.MustCompile(`([\w.%-]+)=([^\s"'\x60\\;]+)`)
	cookieAttributes   = regexp.MustCompile(`(?i)^(?:path|domain|expires|max-age|samesite|version|priority|cookie)$`)
	bearerPattern      = regexp.MustCompile(`(?i)(` + wordStart + `bearer\s+)([A-Za-z0-9._~+/=-]{16,})`)
	basicPattern       = regexp.MustCompile(`(?i)(` + wordStart + `basic\s+)([A-Za-z0-9+/]{8,}={0,2})`)

	knownTokenPattern = regexp.MustCompile(`(` + wordStart + `)(?:` + strings.Join([]string{
		`ipsocli_[A-Za-z0-9_-]{16,}`,
		`gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}`,
		`gl(?:pat|dt|rt|cbt|ptt|ft|soat|agent|oas|ffct|imt)-[A-Za-z0-9_.-]{20,}`,
		`sk-[A-Za-z0-9_-]{20,}`,
		`xox[abprs]-[A-Za-z0-9-]{10,}`,
		`(?:AKIA|ASIA)[0-9A-Z]{16}\b`,
		`eyJ[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]*){2,4}`,                            // JSON Web Token
		`[rs]k_(?:live|test|prod)_[A-Za-z0-9]{10,}|whsec_[A-Za-z0-9+/]{20,}={0,2}`, // Stripe
		`[A-Za-z0-9]{14}\.atlasv1\.[A-Za-z0-9_=-]{60,}`,                            // HCP Terraform
	}, "|") + `)`)
	// Whoever knows the address of a webhook can write to its channel.
	webhookPattern = regexp.MustCompile(`(?i)(hooks\.slack\.com\\?/(?:services|workflows|triggers)\\?/|discord(?:app)?\.com\\?/api\\?/(?:v\d+\\?/)?webhooks\\?/)((?:[\w-]|\\?/){20,})`)

	// The user and the password can hold a backslash, but not an escaped line break.
	urlUserPattern = regexp.MustCompile(`(?i)([a-z][a-z0-9+.-]*:\\?/\\?/)((?:[^\s/?#:"'\x60<>\\]|\\[^\s/"'\x60\\nrt])*)(:(?:[^\s/"'\x60<>\\]|["']\w|\\[^\s/"'\x60\\nrt])*)?@`)
	// A name after $ is a variable, not a mailbox: $TOKEN@example.com.
	emailPattern = regexp.MustCompile(`(^|\\[nrt]|[^\w$])\w[\w.%+-]*@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b`)
)

// The parts of namedSecretPattern, which recognizes a secret by the name in front of it.
const (
	// The name has no boundary on its left, because it ends longer names: DB_PASSWORD, refreshToken.
	secretName = `(?:password|passwd|passphrase|pwd|(?:_|db)pass|token|secret(?:[ _-]?(?:key(?:_base)?|string|data|value))?|(?:api|access|account|private)[ _-]?key)`

	assignment = `(?:[:?]?=|:)[ \t]*`
	// The input can be text inside JSON, with its line breaks and quotes escaped.
	lineBreak = `(?:\r?\n|(?:\\+r)?\\+n)`
	// An escaped line break ends the text around the value. With two backslashes it is a part of the value.
	escapedValue = `[bflnru@$]{0,2}(?:\\+"\\+")?\\+"((?:[^"\\\s]|\\[^"\\\snrt]|\\{2,}[^"\\\s])(?:[^"\\\n]|\\[^"\\\nnrt]|\\{2,}[^"\\\n])*)?\\+"`
	// A quote with a space after it ends a string instead: "password=" + password.
	quotedValue = `[bflnru@$]{0,2}(?:(?:"")?"((?:[^"\\\s]|\\.)(?:[^"\\\n]|\\.)*)?"|'((?:[^'\\\s]|\\.|'')(?:[^'\\\n]|\\.|'')*)?'|\x60([^\x60\s][^\x60\n]*)?\x60)`
	// Text inside other text can have its quotes doubled: ""password"":""fake"". Two quotes in front of a comma or of
	// another sign that code puts there are an empty text: password:"",user:"".
	doubledStart = `[^\s"'\x60\\,;:.+&|?)\]}=<>/*-]`
	doubledValue = `[bflnru@$]{0,2}(?:""(` + doubledStart + `[^"\n]*)""|''(` + doubledStart + `[^'\n]*)''|\\+"\\+"(` + doubledStart + `[^"\\\n]*)\\+"\\+")`
	openDoubled  = `[bflnru@$]{0,2}(?:""|''|\\+"\\+")(?P<open>` + doubledStart + `)`
	// A group with a name is the start of a value without quotes, or without the second one. bareEndPattern finds its end.
	bareValue = `(?:\\*["'\x60](?P<unclosed>[^\s"'\x60+])|(?P<bare>\$\{[^{}\n]*\}|\\+[^\s"'\x60\\nrt]|[^\s"'\x60\\]))`
	lineValue = `(?P<line>[^\s"'\x60,}=\\]*[^\s"'\x60,}=:\\]={0,2})(?:[ \t]+#|[ \t]*(?:` + lineBreak + `|["'\x60](?:[\s,;)}\]]|$)|$))`

	memberAccess = `(?:[?!]?\.|->|::)`
)

var (
	namedSecretPattern = regexp.MustCompile(`(?i)` + strings.Join([]string{
		// An alternative without a value group keeps its text. First comes where a secret is kept: an address in AWS,
		// the name of a Kubernetes Secret, or of one of its keys.
		`arn:[\w-]*:secretsmanager:[^\s"',]*`,
		`\{\{resolve:(?:\$\{[^\s"'{}]*\}|[^\s"'{}])*|:SecretString:[\w.:/-]*\}\}`,
		`(?:existing|pull|tls|\bca)[_-]?secret(?:[_-]?key)?\\*["']?[ \t]*[:=][ \t]*\\*["']?(?-i:[a-z0-9][a-z0-9.-]*)\\*["']?(?:[\s,)}\]\\]|$)`,
		`secretKey:[ \t]*[\w.-]+[\s+-]+remoteRef`,
		// The address that nginx forwards to.
		`proxy_pass\W*https?:`,
		// ${NAME:?message} and ${NAME:+text} do not hold the value.
		`\$\{\w+:?[?+]`,
		// The end of "if token:", with a statement on the next line.
		secretName + `["'\x60)\]]*:[ \t]*` + lineBreak + `[+-]?[ \t]+(?:return|break|continue|pass|raise|yield)(?:[\s;\\]|$)`,
		`(?P<name>` + secretName + `)` +
			// The value can be the next field: name: DB_PASSWORD, value: ...
			`(?:(?:[\s,"'+-]|\\+[nr]?)+value)?` +
			// What ends the name in "password": ..., env["PASSWORD"] = ... and password[] = ...
			`(?:["'\x60\\]+\]?|\[\d*\])?[ \t]*(?:` + strings.Join([]string{
			// After a comparison, an arrow, a default or a declared type, only text in quotes is a value.
			`(?:[!=]==?|=>|\|\||\?\?|\|[ \t]*(?:default|d)\b|:[ \t]*&?\w[\w.<>\[\]]*(?: ?\| ?\w+)*\??[ \t]*=)[ \t(]*(?:` + doubledValue + `|` + quotedValue + `|` + escapedValue + `)`,
			// On the next line, a value without quotes stands alone or has a comment behind it. Anything else is another
			// field.
			// Text in quotes there can be a name too: "password": ...
			assignment + `(?:[|>][+-]?)?` + lineBreak + `[+-]?[ \t]*(?:(?:` + doubledValue + `|` + quotedValue + `|` + escapedValue + `)[ \t]*(?:[^\s:=]|` + lineBreak + `|$)|` + lineValue + `)`,
			// Ansible marks a text that is not a template: !unsafe "...".
			assignment + `(?:!unsafe[ \t]+)?(?:` + doubledValue + `|` + openDoubled + `|` + quotedValue + `|` + escapedValue + `|` + bareValue + `)`,
		}, "|") + `)`,
	}, "|"))
	// bareEndPattern is a space, a quote, the next field of a connection string or of a query, the next call, also in
	// brackets of its own, or an escaped line break.
	bareEndPattern = regexp.MustCompile(`\\*["'\x60]|\s|[;&,][^\w\s"'\x60\\]*[A-Za-z](?:[\w.-]+[=:]|[A-Za-z.]+[({])|\\+[nrt]|$`)
	// innerQuotePattern is a quote inside a value, with the characters in front of it and after it. A shell needs up to
	// five signs for one quote: 'fa'"'"'ke'.
	innerQuotePattern = regexp.MustCompile(`^[^\s,;:=?(\[{](?:\\*["'\x60]){1,5}[\w!?@#$^*~=<(\[{\x{80}-\x{10FFFF}-]`)
	// quotedEndPattern is the same in front of the next field, href="?token=x"class="y", in front of the name of another
	// secret, or in front of a tag: <code>token="x"</code>.
	quotedEndPattern = regexp.MustCompile(`^.(?:\\*["'\x60]){1,5}(?:[A-Za-z][\w.-]+(?:\\*["'\x60])?[ \t]*[=:][ \t]*\\*["'\x60]|(?i:[\w.-]*` + secretName + `)[ \t]*[=:]|</?[A-Za-z][^<>\n]*>)`)
)

// The parts of contextPattern and of commands.
const (
	// A command takes a word as it is. A sign in front of it is another option, a variable or a part of a help text.
	wordValue = `(?P<word>[^\s"'\x60\\<>|&;()\[\]{}$%-])`
	anyValue  = `(?:` + quotedValue + `|` + escapedValue + `|` + wordValue + `)`
	// A text without a space. One with spaces is a message: password("Enter your password").
	textValue = `\\*["']([^\s"'\x60\\-][^\s"'\\]*)\\*["']`
	// These names have other meanings too, so only a value with letters and digits is hidden behind them.
	mixedText  = `\\*["'](?P<mixed>[^\s"'\x60\\${%<][^\s"'\\]*)\\*["']`
	mixedValue = `(?P<mixed>[^\s"'\x60\\,;:.=&|<>(){}\[\]$%]+)`

	passwordName = `(?:password|passwd|passphrase|pwd)`
	passName     = `(?:(?-i:[a-z0-9]Pass)|(?:\b|_)pass)`

	optionStart = `(?:^|[\s"'\x60(\[])--?`
	// A command that goes on in the next line, also inside JSON.
	continued = `[ \t]*(?:\\\r?\n|\\{3,}n)[ \t]*`
	// sameCommand is a part of a command, restOfCommand all that is left of it.
	restOfCommand = `(?:[^\n|;&\\]|&\w|\\\r?\n|\\[^nr\n])*`
	sameCommand   = restOfCommand + `?`

	xmlOpen  = `(?:<|\\+u003[cC])`
	xmlClose = `(?:>|\\+u003[eE])`
	xmlSpace = `(?:\s|\\+[nrt])*`
)

var (
	// contextPattern recognizes a secret by a name without an equals sign or a colon behind it. As above, an alternative
	// without a value group keeps its text.
	contextPattern = regexp.MustCompile(`(?i)` + strings.Join([]string{
		// Some options have no value, and --secret is mostly the name of one. So is withSecret("db").
		optionStart + `(?:(?:no|ask|show|use|with|prompt|print|skip|reset)[_-][\w-]*|(?:[\w-]*-)?(?:build|pull|tls|from|with|existing)-secret|secret)(?:[\s"'\x60]|$)`,
		`(?:set|with|\.)secret\(`,
		// The password of a user in front of a text: app:password "https://...".
		`[:.$]` + passwordName + `[ \t]`,
		`(?:` + strings.Join([]string{
			// An option of a command, also in a list of YAML: --db-password fake.
			optionStart + `[\w.-]*?` + secretName + `(?: |` + continued + `|\\*["']?` + lineBreak + `[+-]?[ \t]*- )`,
			// A variable of a Dockerfile or a shell, and a setting of a tool.
			wordStart + `(?:(?-i:ENV)|setx|setenv|set -\w+|configure set|config set)[ \t]+[\w.:/-]*?` + secretName + `[ \t]+`,
			// The password of sshpass, and the one in .netrc.
			`\bsshpass (?-i:-p) ?`,
			`\blogin[ \t]+\S+\s+password[ \t]+`,
		}, "|") + `)` + anyValue,
		// The same in a list: "--password", "fake".
		optionStart + `[\w.-]*?` + secretName + `\\*["'],\s*` + textValue + `\s*[,)\]]`,
		// SQL, Gradle, C and PowerShell.
		`(?:` + passwordName + `|identified (?:with \w+ )?by|convertto-securestring(?: -string)?)[ \t]+` + textValue,
		// A call with one text: setPassword("fake"), .password("fake").
		`(?:(?:set|with|dial)\w*?` + secretName + `|\.(?:` + passwordName + `|(?:api|secret|access)_?key|client_?secret|(?:access|auth|refresh|bearer)_?token))\([ \t]*` + textValue + `[ \t]*\)`,
		// XML: <password>fake</password>, and a pair of a name and a value.
		`(?:` + xmlOpen + `[\w:.-]*?` + secretName + `(?:[ \t][^<>\\]*)?` + xmlClose + `|` + secretName + `</(?:key|name)>\s*<(?:string|value)>)` +
			xmlSpace + `(?:<!\[CDATA\[)?([^\s<>{$\\][^<>\\\n]*?)(?:\]\]>)?` + xmlSpace + xmlOpen + `\\*/`,
		`\bname=\\*["'][\w.-]*?` + secretName + `\\*["']>\s*(?:<value>)?` + mixedValue + `</`,
		`(?:` + passName + `|credentials)(?:\\*["']\]?)?[ \t]*(?:=>|[:=])[ \t]*` + mixedText,
		passName + `(?:=` + mixedValue + `(?:[\s"'\x60\\,;&]|$)|:[ \t]+` + mixedValue + `[ \t]*(?:#|` + lineBreak + `|$))`,
	}, "|"))
	// commands take a password behind a short option, in some cases more than once.
	commands = []command{
		newCommand(`(?:docker|podman|nerdctl|buildah|skopeo|helm|oras|crane|az|oc|cf)\b`+sameCommand+`\blogin\b`, `-p[ =]?`+anyValue),
		newCommand(`(?:mysql|mariadb)[\w-]*`, `-p`+anyValue),
		newCommand(`redis-cli\b`, `-a `+anyValue),
		newCommand(`curl\b`, `(?:-[A-Za-z]*[uU]|--(?:proxy-)?user)[ =]?["']?[^\s:"'\\]+:`+wordValue),
	}
	// helpWordPattern is a word that a help text puts behind an option: --password PASSWORD, "the --password option".
	helpWordPattern = regexp.MustCompile(`^(?:[A-Z][A-Z_]*|(?i:flags?|options?|arg(?:ument)?s?|param(?:eter)?s?|values?|switch|settings?|fields?|with|without|via|using|requires?|needs?|takes?|accepts?|expects?|sets?|was|were|has|have|may|as|on|by|at|so|than|instead|cannot|also|but|then|which|because|unless|until|before|after|here|there))[\]).,:;]*$`)
)

// The parts of openPattern. A password can hold brackets too, so they have to stand where code puts them.
const (
	// The name of a function or of a type. One with many numbers is a password: k3y7f9a(x).
	openName = `[&*@$:!#+]*(?:\[\])?[A-Za-z_]+(?:\d+[A-Za-z_]+){0,2}\d*(?:` + memberAccess + `\w+)*[?!]?`
	// No word follows a closing bracket directly, except in []byte.
	openArgs = `(?:\[\]|[^\^%#@~|<&\\)}\]]|[)}\]]+[^\^%#@~|<&\\)}\]\w])*`
	openEnd  = `(?:["'\x60, ]|[)}\]]+(?:[,"'\x60]|[?!]?\.[\w.]*|[;:!?]+)?)`
)

// yamlTag is the name of a tag that has a reference or a condition behind it: the functions of CloudFormation, and tags
// of Ansible, GitLab, Docker Compose and others. Any other word after an exclamation mark can be a password.
const yamlTag = `(?i:and|base64|condition|env|env_?var|equals|file|findinmap|getatt|if|importvalue|include|input|join|not|or|ref|reference|reset|secret|select|split|sub|transform|vault)`

// These patterns recognize a value that can hold a secret of its own: {password: "...", getToken("..."), $(...) or {{ ... }}.
var (
	openPattern     = regexp.MustCompile(`^(?:(?:` + openName + `)?[({\[](?:\\+["'\x60]|` + openArgs + openEnd + `|&\w.*)?|[A-Z][A-Za-z]*<[\w.<>\[\]]*[)\]};,(\[{:?!]*["'\x60]?)\s?$`)
	templatePattern = regexp.MustCompile(`^(?:\$\(|\$?\{\{)`)
	// fieldPattern is a field in front of a space. Code has other signs there: "==", "=>" or an attribute as in user={user}.
	fieldPattern = regexp.MustCompile(`^[\w.-]+=[^=>{]|;$`)
	// attributePattern is the next attribute behind an empty one: token=""id="x".
	attributePattern = regexp.MustCompile(`^[\w:-]+=\\*["']`)
	// settingPattern is what stands in front of NAME=value in a Dockerfile, a shell or a list of YAML: "ENV ",
	// "docker run -e ", "- ".
	settingPattern = regexp.MustCompile(`(?:(?:^|\n|\\n)[ \t+-]*(?i:env|arg|run|export|setx?)[ \t]+|\s(?:--[A-Za-z][\w-]*|-[A-Za-z])[ \t]+|(?:^|\n|\\n)[+-]?[ \t]*- )$`)
	// People choose a word and a number in brackets as a password: Summer(2026).
	wordNumberPattern = regexp.MustCompile(`^[A-Z][a-z]+\(\d{2,}\)`)
)

// placeholderName is the name in {password} or %PASSWORD%: a word without digits, a number as in {0}, or a word with a
// short number that ends with the name of a secret as in {db1_password}. Any other word with digits can be a password,
// which JDBC and ODBC put in braces: password={fake2026};encrypt=true. So can words with hyphens.
const placeholderName = `(?i:(?:[a-z_.]|->)*|\d+|(?:[a-z_.]|->)*\d{1,2}(?:[a-z_.]|->)*` + secretName + `)`

// placeholderCall is what can follow that name: {getPassword()}, {decrypt(password).value}, {credentials[0]}.
const placeholderCall = `(?i:(?:(?:\([a-z_.]*\)|\[(?:[a-z_.]*|\d+)\])(?:[a-z_.]|->)*)*)`

// These patterns recognize a value that is not a secret. A check for hard-coded credentials has to see it.
var (
	constantPattern = regexp.MustCompile(`^(?:` + strings.Join([]string{
		// Nothing, a mask, one character, or a version as in "jsonwebtoken": "^9.0.2".
		`[^\pL\pN]*|\w|\d\d|[~^<>=v]*\d+\.\d+\.\d+[\w.-]*`,
		// Settings, types and the words that code and prose put after a name.
		`(?i:true|false|yes|no|on|off|null|nil|none|undefined|required(?:\|.*)?|optional|read|write|bearer|basic|token)`,
		`(?i:&?str|&?string|text|bool|boolean|bytes|object|any|unknown|number|int|integer|secretstr)`,
		`(?i:new|await|async|function|range|keyof|typeof|the|a|an|it|its|this|that|your|our|only|is|are|if|when|used|see|for|from|to|in|of|or|and|not|must|should|will|can|got|missing|invalid|expired|empty|status)`,
		`(?i:(?:do|does|did|is|are|was|were|has|have|had|ca|could|wo|would|should|must|need)n['’]t|(?:it|that|what|there|here|who|let)['’]s|(?:i|you|we|they|it|that)['’](?:m|re|ve|ll|d))`,
		// What follows == or ::, and the start of a placeholder: <your password>. A key without data is a placeholder too.
		`[=>:]{1,2}[A-Za-z_$][A-Za-z_$.:>-]*|</?[A-Za-z_ .-]*|-----BEGIN`,
	}, "|") + `)$`)
	// referencePattern is code or a reference. A constant can be the start of a longer value, a reference is complete:
	// no'fake, "${value}"${attributes}.
	referencePattern = regexp.MustCompile(`^(?:` + strings.Join([]string{
		// Code: what stands between "password=" and "&user=", and a regular expression.
		`["'\x60]?\s*[+.]\s*[A-Za-z_$][\w.$>-]*(?:\(.*)?\s*[+.(\[,]\s*["'\x60]?|[),;].*\s.*[+(\[,=]\s*`,
		`/\^.*`,
		// Variables: $PASSWORD, %PASSWORD%, ${env:PASSWORD}, ${PASSWORD:?message}, {{ password }}, var.password.
		`\$(?:[A-Z_][A-Z0-9_]*|\d)(?:@.*)?|%` + placeholderName + `%`,
		`\$\{(?:(?:env|ssm|self|opt):[^{}]*|[a-z][^{}:|?=]*|[\w.]+(?::?(?:\?[^{}]*|[-=]))?)\}?(?:@.*)?`,
		`\$?\{\{.*|(?:vars?|local|data|module|each|self|this|secrets|env|process\.env|config|settings)\.[\w.-]+`,
		// Addresses: aws_ssm_parameter.db.value, op://prod/db/password, !Ref.
		`[a-z]+_\w+(?:\.[\w-]+){2,}|(?:arn|op|vault|env|file|secretref|ref\+\w+):.*|!` + yamlTag,
		// Files: /run/secrets/token, ./server.key, also in a shell: `cat /run/secrets/token`.
		`(?:cat )?[.~]{0,2}(?:/[a-z0-9_.-]+){2,}|[a-z0-9_./~-]+\.(?:pem|key|crt)`,
		// Templates of Ruby and PHP with one variable and no text of their own: <%= ENV['PASSWORD'] %>, <?= $password ?>.
		`<[%?](?:=|php echo)\s*[$@]?\w[\w$:.>-]*(?:[(\[][$:]?["']?[\w.-]*["']?[)\]][\w.>-]*)*;?\s*[%?]>`,
		// Placeholders: {password}, #{password}, {$password}, <password>, <your password>, %s, %(password)s. The last one
		// is a parameter of an OAuth challenge.
		// A tag can also end the text around a name: <b>Password:</b>.
		`#?\{\$?` + placeholderName + placeholderCall + `\}|</?(?i:h\d|[a-z_.-]*|[\w.-]*` + secretName + `|[\w .-]* [\w .-]*)>|(?:\w+=)?%[-+#0-9.*]*[a-zA-Z]|%\(\w+\)s|[a-z]+(?:_[a-z]+)+=`,
		// A marker, and what surrounds it.
		`\[REDACTED_[A-Z_]+\](?:\\n|[)\]};,(\[{])*`,
	}, "|") + `)$`)
	// memberPattern is a variable or a member: $password, user.token.
	memberPattern = regexp.MustCompile(`^(?:[&*$@]+[\w:]+(?:` + memberAccess + `\w+)*|\w+(?:` + memberAccess + `\w+)+)$`)
	// defaultPattern is the start of ${NAME:-value}, where only the default can be a secret.
	defaultPattern    = regexp.MustCompile(`^\$\{\w+:?[-=]`)
	secretNamePattern = regexp.MustCompile(`(?i)authorization|(?:\b|_)(?:pass|key)\b|` + secretName)
)

const (
	// closers end what surrounds a bare value.
	closers = ")]};,([{"
	// maxNestedValue bounds a value that is searched again for names of its own, which keeps the search linear.
	maxNestedValue = 200
	// maxPasses bounds the repetition in Redact. Real text needs two passes: one to redact and one to confirm.
	maxPasses = 5
)

// Redact strips common private keys, bearer credentials, API tokens, key-value secrets, URL credentials,
// and email addresses before any excerpt leaves the runner or agent (ADR-0160). It keeps a reference to a
// secret, such as ${DB_PASSWORD}, because a check for hard-coded credentials has to tell the two apart.
// Because pattern-based redaction is a best-effort defense-in-depth control rather than a formal DLP guarantee
// against custom or unpatterned secrets, operators must still scope check targets and enable tenant LLM
// evaluation explicitly.
//
// The control plane redacts the text again and looks for quotes in the result, so a second call must change
// nothing. A marker can complete a pattern that was not there before, hence the repetition.
func Redact(input string) string {
	for range maxPasses {
		out := redactOnce(input)
		if out == input {
			break
		}
		input = out
	}
	return input
}

func redactOnce(input string) string {
	out := input
	if strings.Contains(input, "PRIVATE KEY") {
		out = keyPattern.ReplaceAllStringFunc(out, redactKey)
		out = cutKeyPattern.ReplaceAllStringFunc(out, redactCutKey)
		out = keyRestPattern.ReplaceAllString(out, "${1}"+redactedPrivateKey)
	}
	out = redactCredentials(out, authHeaderPattern, func(v string) bool {
		return isReference(v) || parameterPattern.MatchString(v) || headerCallPattern.MatchString(v)
	})
	out = redactCredentials(out, otherAuthPattern, func(v string) bool { return isReference(v) || !isMixed(v) })
	out = cookiePattern.ReplaceAllStringFunc(out, redactCookies)
	out = redactCredentials(out, bearerPattern, isReference)
	out = redactCredentials(out, basicPattern, isPlainText)
	out = knownTokenPattern.ReplaceAllString(out, "${1}"+redactedSecret)
	out = webhookPattern.ReplaceAllString(out, "${1}"+redactedSecret)
	out = urlUserPattern.ReplaceAllStringFunc(out, redactURLUser)
	out = redactNamedSecrets(out, namedSecretPattern)
	out = redactNamedSecrets(out, contextPattern)
	for _, c := range commands {
		out = c.redact(out)
	}
	return emailPattern.ReplaceAllString(out, "${1}"+redactedEmail)
}

// redactKey hides the data of a private key. Anything else between the two markers stays, or an author could hide code
// from the model there.
func redactKey(key string) string {
	m := keyPattern.FindStringSubmatch(key)
	var out strings.Builder
	rest := m[2]
	for {
		line := keyLinePattern.FindStringSubmatchIndex(rest)
		if line == nil {
			break
		}
		front := rest[:line[2]]
		out.WriteString(front + redactedPrivateKey)
		rest = rest[line[3]:]
		// The last line is shorter. The same stands in front of it, where the time or the number of a line can differ.
		if n := len(front); n <= len(rest) && digitPattern.ReplaceAllString(rest[:n], "0") == digitPattern.ReplaceAllString(front, "0") {
			if last := shortKeyPattern.FindStringSubmatch(rest[n:]); last != nil && !plainWordPattern.MatchString(last[1]) {
				out.WriteString(rest[:n] + redactedPrivateKey)
				rest = rest[n+len(last[1]):]
			}
		}
	}
	out.WriteString(rest)
	if body := out.String(); body != m[2] && keyFramePattern.MatchString(body) {
		return redactedPrivateKey
	}
	return m[1] + out.String() + m[3]
}

// redactCutKey hides a key that has no end. A plain word behind its last line is not a part of it.
func redactCutKey(key string) string {
	m := cutKeyPattern.FindStringSubmatch(key)
	if plainWordPattern.MatchString(m[2]) {
		return redactedPrivateKey + m[1] + m[2] + m[3]
	}
	return redactedPrivateKey + m[3]
}

// redactCookies hides the values in a cookie header. The attributes stay, because a check can be about them.
func redactCookies(header string) string {
	return cookieValuePattern.ReplaceAllStringFunc(header, func(field string) string {
		if m := cookieValuePattern.FindStringSubmatch(field); !cookieAttributes.MatchString(m[1]) && !isReference(m[2]) {
			return m[1] + "=" + redactedSecret
		}
		return field
	})
}

// redactCredentials replaces the second group of pattern unless keep holds for it.
func redactCredentials(text string, pattern *regexp.Regexp, keep func(string) bool) string {
	return pattern.ReplaceAllStringFunc(text, func(match string) string {
		if m := pattern.FindStringSubmatch(match); !keep(m[2]) {
			return m[1] + redactedSecret
		}
		return match
	})
}

// isPlainText reports whether word is not an encoded user name and password, because "basic" is also English.
func isPlainText(word string) bool {
	raw, err := base64.RawStdEncoding.DecodeString(strings.TrimRight(word, "="))
	return err != nil || !utf8.Valid(raw) || !strings.Contains(string(raw), ":")
}

func redactURLUser(match string) string {
	m := urlUserPattern.FindStringSubmatch(match)
	scheme, user, secret := m[1], m[2], strings.TrimPrefix(m[3], ":")
	// A web address needs no user name, so one without a password is a token.
	if secret == "" && user != "git" && strings.Contains(scheme, "http") {
		secret = user
	}
	if isReference(secret) {
		return match
	}
	return scheme + redactedCredentials + "@"
}

func redactNamedSecrets(text string, pattern *regexp.Regexp) string {
	var out strings.Builder
	for {
		match := pattern.FindStringSubmatchIndex(text)
		if match == nil {
			out.WriteString(text)
			return out.String()
		}
		start, end, value := namedValue(text, match, pattern.SubexpNames())
		out.WriteString(text[:start])
		out.WriteString(value)
		text = text[end:]
	}
}

// A command is where a command starts, and one of its options with a password or, without one, all that is left of it.
type command struct{ start, option *regexp.Regexp }

func newCommand(start, option string) command {
	return command{regexp.MustCompile(`\b` + start), regexp.MustCompile(`^(?:` + sameCommand + `\s` + option + `|` + restOfCommand + `)`)}
}

func (c command) redact(text string) string {
	var out strings.Builder
	for {
		place := c.start.FindStringIndex(text)
		if place == nil {
			out.WriteString(text)
			return out.String()
		}
		out.WriteString(text[:place[1]])
		text = text[place[1]:]
		for hasOption := true; hasOption; {
			match := c.option.FindStringSubmatchIndex(text)
			hasOption = slices.Max(match[2:]) >= 0
			start, end, value := namedValue(text, match, c.option.SubexpNames())
			out.WriteString(text[:start] + value)
			text = text[end:]
		}
	}
}

// namedValue finds the value in a match of a pattern with these groups and returns the text that takes its place.
// The search goes on from end.
func namedValue(text string, match []int, groups []string) (start, end int, replacement string) {
	start, end = match[1], match[1]
	name, nameEnd := 0, 0
	kind := ""
	for i, group := range groups {
		if i == 0 || match[2*i] < 0 {
			continue
		}
		if group == "name" {
			name, nameEnd = match[2*i], match[2*i+1]
		} else {
			start, end, kind = match[2*i], match[2*i+1], group
		}
	}
	if start == end {
		return start, end, ""
	}
	if nameEnd == 0 {
		// contextPattern has the name in front of the space, the quote or the bracket before the value.
		front := strings.TrimRight(text[:start], " \t\r\n\\\"'(,>-")
		name, nameEnd = len(strings.TrimRightFunc(front, unicode.IsLetter)), len(front)
	}
	bare, setting := kind != "" && kind != "mixed", kind == "word"
	if bare {
		end += bareEndPattern.FindStringIndex(text[end:])[0]
		// Code has spaces around the equals sign.
		setting = setting || isSetting(text[:nameEnd], nameEnd-name, text[nameEnd:start], text[start:end])
	}
	if kind == "word" && helpWordPattern.MatchString(text[start:end]) || kind == "mixed" && !isMixed(text[start:end]) ||
		kind == "open" && attributePattern.MatchString(text[start:]) {
		return end, end, ""
	}
	// Where all of the value starts, and the quote in front of it. A secret that goes on after its closing quote needs
	// both: 'fa'ke.
	whole, wholeEnd := start, end
	quote := text[len(strings.TrimRight(text[:start], "\\\"'`")):start]
	if start, end = innerQuotes(text, start, end); start > wholeEnd {
		whole, quote = start, ""
	}
	if inner, innerEnd := defaultValue(text, start, end, bare); inner > start {
		start, end, setting = inner, innerEnd, true
	}
	value := text[start:end]
	if len(value) <= maxNestedValue && (templatePattern.MatchString(value) ||
		isNamedReference(value) && (!setting || !isNameRune(rune(value[0]))) ||
		bare && isOpen(value, text[end:], setting)) {
		return start, start, ""
	}
	reference := value
	if bare && strings.HasSuffix(value, "};") {
		// A connection string puts a semicolon behind it: "Password={password};".
		reference = value[:len(value)-1]
	}
	if referencePattern.MatchString(reference) {
		return start, start + len(reference), reference
	}
	past := pastQuotes(text, end)
	value = text[start:past]
	if isConstant(value) || repeatsName(text[:nameEnd], nameEnd-name, trimEnd(value)) {
		return start, past, value
	}
	if past > end {
		start, value = whole, text[whole:past]
	} else {
		quote = ""
	}
	if bare && !strings.HasPrefix(value, "${") {
		value = strings.TrimRight(value, closers)
	}
	end = start + len(value)
	// The closing quote was inside the secret. Without a new one, the next call would read on to another quote.
	for quote != "" && strings.HasPrefix(text[end:], quote) {
		end += len(quote)
	}
	return start, end, redactedSecret + quote
}

// isMixed reports whether value has letters and digits, as most passwords do.
func isMixed(value string) bool {
	return len(value) >= 6 && strings.ContainsAny(value, "0123456789") && strings.IndexFunc(value, unicode.IsLetter) >= 0
}

// innerQuotes narrows a value with quotes of its own to the text between them. A shell ends a string that way to put a
// variable into it: '{"password":"'$DB_PASSWORD'"}'. In '{"password":"'"$DB_PASSWORD"'"}' the value is only the first
// of these quotes, and the variable starts behind the next one.
func innerQuotes(text string, start, end int) (int, int) {
	quote := text[start : start+1]
	inner := strings.TrimSuffix(text[start+1:end], quote)
	switch {
	case !strings.ContainsAny(quote, "\"'`") || strings.Contains(inner, quote):
		return start, end
	case start+1 == end:
		start = end + bareEndPattern.FindStringIndex(text[end:])[1]
		return start, start + bareEndPattern.FindStringIndex(text[start:])[0]
	default:
		return start + 1, start + 1 + len(inner)
	}
}

// pastQuotes returns the end of a value that goes on after a quote: fa'ke. A quote at the end of a text, or in front of
// the next one, has other characters around it.
func pastQuotes(text string, end int) int {
	for {
		quote := innerQuotePattern.FindStringIndex(text[end-1:])
		if quote == nil || quotedEndPattern.MatchString(text[end-1:]) {
			return end
		}
		end += quote[1] - 1
		end += bareEndPattern.FindStringIndex(text[end:])[0]
	}
}

// isOpen reports whether a value without quotes is code that holds other values: a call, an object or a type.
// rest is the text behind the value.
func isOpen(value, rest string, setting bool) bool {
	next := strings.TrimLeft(rest, `\`)
	if next != "" {
		next = next[:1]
	}
	switch {
	case strings.HasPrefix(rest, `\`) && strings.ContainsAny(next, "nrt"):
		next = "\n"
	case strings.ContainsAny(next, "\"'`"):
		// Only code has text in quotes behind an opening bracket or a comma: get("name").
		setting = setting && strings.TrimRight(value, "([{,") == value
	}
	return !setting && !wordNumberPattern.MatchString(value) && openPattern.MatchString(value+next)
}

// isSetting reports whether NAME=value stands in a settings file, a shell, a query or a connection string, which take
// the value as it is. Code has a space or a bracket in front of an argument, a comma behind it, or a sign in front of a
// variable. before ends with the name, of which nameLength bytes say that it is a secret. sign is what stands between
// the name and the value.
func isSetting(before string, nameLength int, sign, value string) bool {
	braces := strings.HasPrefix(value, "{") && strings.HasSuffix(value, "};")
	outside := strings.TrimRightFunc(before, isNameRune)
	if sign != "=" || strings.HasSuffix(value, ",") {
		// Password = {value}; is an object in code, unless it stands behind another field.
		return braces && strings.TrimSpace(sign) == "=" && followsField(outside)
	}
	secret := before[len(before)-nameLength:]
	return secret == strings.ToUpper(secret) || before[len(outside)] == '-' ||
		strings.TrimRight(outside, " \t,([{$@") == outside || followsField(outside) ||
		settingPattern.MatchString(outside[max(0, len(outside)-40):]) || braces
}

// followsField reports whether text ends with a field of a connection string and a space: "Server=db; " or "host=db ".
func followsField(text string) bool {
	front := strings.TrimRight(text, " \t")
	return front != text && fieldPattern.MatchString(front[strings.LastIndexAny(front, " \t\n\\\"'`,")+1:])
}

func isNameRune(r rune) bool {
	return strings.ContainsRune("_.-", r) || unicode.IsLetter(r) || unicode.IsDigit(r)
}

// defaultValue narrows a value such as ${NAME:-default} to its default. When the value goes on after the closing
// bracket, as in ${PREFIX:-fa}ke, all of it is the secret.
func defaultValue(text string, start, end int, bare bool) (int, int) {
	for end-start <= maxNestedValue {
		name := defaultPattern.FindString(text[start:end])
		if name == "" {
			break
		}
		inner, depth := start+len(name), 0
		brace := inner
		for ; brace < end && (text[brace] != '}' || depth > 0); brace++ {
			if text[brace] == '}' {
				depth--
			} else if strings.HasPrefix(text[brace:end], "${") {
				depth++
			}
		}
		if brace+1 < end && (!bare || !strings.Contains(closers, text[brace+1:brace+2])) {
			break
		}
		start, end = inner, brace
	}
	return start, end
}

// isReference reports whether value points to a secret, or is no secret at all.
func isReference(value string) bool {
	return isConstant(value) || isNamedReference(value)
}

func isConstant(value string) bool {
	for _, v := range []string{value, trimEnd(value)} {
		if constantPattern.MatchString(v) || referencePattern.MatchString(v) {
			return true
		}
	}
	return false
}

// isNamedReference reports whether value is a variable or a member whose name says that it holds a secret.
func isNamedReference(value string) bool {
	return memberPattern.MatchString(trimEnd(value)) && secretNamePattern.MatchString(value)
}

// trimEnd removes what code and prose put after a value.
func trimEnd(value string) string {
	return strings.TrimRight(strings.TrimSpace(value), closers+".:?!")
}

// repeatsName reports whether a value is the name it is assigned to, as in token=token, Token: token and token: TOKEN.
// before ends with that name, of which nameLength bytes say that it is a secret.
func repeatsName(before string, nameLength int, value string) bool {
	if len(value) < nameLength || len(value) > len(before) {
		return false
	}
	name := strings.ReplaceAll(before[len(before)-len(value):], "-", "_")
	value = strings.ReplaceAll(value, "-", "_")
	return name[1:] == value[1:] && strings.EqualFold(name[:1], value[:1]) || strings.ToUpper(name) == value
}
