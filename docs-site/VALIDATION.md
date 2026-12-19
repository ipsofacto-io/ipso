# Five-person quickstart validation

Five people who do not maintain ipso should finish the five-minute quickstart on the published site. This note is the protocol. It does not record those five runs, and it does not send telemetry.

## Who

Five people outside the ipso maintainers. Each person uses their own machine and their own notes. No shared account, no screen recording uploaded to this repository, and no analytics on the site.

## What they run

From an empty scratch directory, not this repository:

```sh
go install github.com/ipsofacto-io/ipso/cmd/ipso@v0.7.0
ipso init
# Create the sample record from the quickstart before checking it.
ipso check
```

They may use a release binary instead of `go install`. They record which one.

## What they write back

A short note, by email or a private issue, with:

- pass or fail
- the install method
- the first line `ipso init` printed
- the first line `ipso check` printed
- anything that blocked them, in their own words

Do not ask them to paste a token, a receipt, or a private repository path.

## Done when

Five notes say pass, and each one saw `wrote .ipso/config.yaml` (or the already-exists line on a second run) and either `no EDR files found` or a line that ends in `: ok` from `ipso check`. A fail is a fix, not a reason to close the issue. The published host `docs.ipsoplatform.io` has to be the page they followed.
