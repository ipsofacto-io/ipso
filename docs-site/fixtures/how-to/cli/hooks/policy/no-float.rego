package ipso.nofloat

import rego.v1

deny contains "money is a float" if {
	contains(input.content, "float64")
}
