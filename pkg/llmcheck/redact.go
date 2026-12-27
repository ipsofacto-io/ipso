package llmcheck

import (
	"encoding/base64"
	"regexp"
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

// pemBreak is what stands between two lines of a key, also in a diff and inside JSON.
const pemBreak = `(?:\s|\\+[nr]|[+>-])*`

// These patterns recognize a secret by its own shape.
var (
	pemBlockPattern = regexp.MustCompile(`(?s)-----BEGIN [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----.*?-----END [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----`)
	// A diff can hold the start of a key without its end. An encrypted key has headers in front: Proc-Type: 4,ENCRYPTED.
	pemStartPattern = regexp.MustCompile(`-----BEGIN [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----(?:` + pemBreak + `[A-Za-z-]+:[^\n"'\x60\\]*)*(?:` + pemBreak + `[A-Za-z0-9+/=]{20,})+`)

	authHeaderPattern = regexp.MustCompile(`(?i)(authorization\\*["'\x60]?\s*[:=]\s*\\*["'\x60]?(?:bearer|basic|token)\s+)([^\s"'\x60\\,;]+)`)
	bearerPattern     = regexp.MustCompile(`(?i)(` + wordStart + `bearer\s+)([A-Za-z0-9._~+/=-]{16,})`)
	basicPattern      = regexp.MustCompile(`(?i)(` + wordStart + `basic\s+)([A-Za-z0-9+/]{8,}={0,2})`)

	knownTokenPattern = regexp.MustCompile(`(` + wordStart + `)(?:` + strings.Join([]string{
		`ipsocli_[A-Za-z0-9_-]{16,}`,
		`gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}`,
		`gl(?:pat|dt|rt|cbt|ptt|ft|soat|agent|oas|ffct|imt)-[A-Za-z0-9_.-]{20,}`,
		`sk-[A-Za-z0-9_-]{20,}`,
		`xox[abprs]-[A-Za-z0-9-]{10,}`,
		`(?:AKIA|ASIA)[0-9A-Z]{16}\b`,
		`eyJ[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]*){2,4}`, // JSON Web Token
	}, "|") + `)`)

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
			`(?:[!=]==?|=>|\|\||\?\?|\|[ \t]*(?:default|d)\b|:[ \t]*&?\w[\w.<>\[\]]*(?: ?\| ?\w+)*\??[ \t]*=)[ \t(]*(?:` + quotedValue + `|` + escapedValue + `)`,
			// On the next line, a value without quotes stands alone or has a comment behind it. Anything else is another
			// field.
			// Text in quotes there can be a name too: "password": ...
			assignment + `(?:[|>][+-]?)?` + lineBreak + `[+-]?[ \t]*(?:(?:` + quotedValue + `|` + escapedValue + `)[ \t]*(?:[^\s:=]|` + lineBreak + `|$)|` + lineValue + `)`,
			// Ansible marks a text that is not a template: !unsafe "...".
			assignment + `(?:!unsafe[ \t]+)?(?:` + quotedValue + `|` + escapedValue + `|` + bareValue + `)`,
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
		// What follows == or ::, and the start of a placeholder: <your password>.
		`[=>:]{1,2}[A-Za-z_$][A-Za-z_$.:>-]*|</?[A-Za-z_ .-]*`,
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
	out := pemBlockPattern.ReplaceAllString(input, redactedPrivateKey)
	out = pemStartPattern.ReplaceAllString(out, redactedPrivateKey)
	out = redactCredentials(out, authHeaderPattern, isReference)
	out = redactCredentials(out, bearerPattern, isReference)
	out = redactCredentials(out, basicPattern, isPlainText)
	out = knownTokenPattern.ReplaceAllString(out, "${1}"+redactedSecret)
	out = urlUserPattern.ReplaceAllStringFunc(out, redactURLUser)
	out = redactNamedSecrets(out)
	return emailPattern.ReplaceAllString(out, "${1}"+redactedEmail)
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

func redactNamedSecrets(text string) string {
	var out strings.Builder
	for {
		match := namedSecretPattern.FindStringSubmatchIndex(text)
		if match == nil {
			out.WriteString(text)
			return out.String()
		}
		start, end, value := namedValue(text, match)
		out.WriteString(text[:start])
		out.WriteString(value)
		text = text[end:]
	}
}

// namedValue finds the value in a match of namedSecretPattern and returns the text that takes its place.
// The search goes on from end.
func namedValue(text string, match []int) (start, end int, replacement string) {
	start, end = match[1], match[1]
	bare := false
	for i, group := range namedSecretPattern.SubexpNames() {
		if i > 0 && group != "name" && match[2*i] >= 0 {
			start, end, bare = match[2*i], match[2*i+1], group != ""
		}
	}
	if start == end {
		return start, end, ""
	}
	setting := false
	if bare {
		end += bareEndPattern.FindStringIndex(text[end:])[0]
		// Code has spaces around the equals sign.
		setting = text[match[3]:start] == "=" && isSetting(text[:match[3]], match[3]-match[2], text[start:end])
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
	if isConstant(value) || repeatsName(text[:match[3]], match[3]-match[2], trimEnd(value)) {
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
// variable. before ends with the name, of which nameLength bytes say that it is a secret.
func isSetting(before string, nameLength int, value string) bool {
	if strings.HasSuffix(value, ",") {
		return false
	}
	secret := before[len(before)-nameLength:]
	outside := strings.TrimRightFunc(before, isNameRune)
	return secret == strings.ToUpper(secret) || before[len(outside)] == '-' ||
		strings.TrimRight(outside, " \t,([{$@") == outside || followsField(outside) ||
		strings.HasPrefix(value, "{") && strings.HasSuffix(value, "};")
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
	name := before[len(before)-len(value):]
	return name[1:] == value[1:] && strings.EqualFold(name[:1], value[:1]) || strings.ToUpper(name) == value
}
