package ipso.checkout_timeouts

import rego.v1

deny contains "the timeout is longer than 5 seconds" if {
	some match in regex.find_all_string_submatch_n(`([0-9]+) \* time\.Second`, input.content, -1)
	to_number(match[1]) > 5
}
