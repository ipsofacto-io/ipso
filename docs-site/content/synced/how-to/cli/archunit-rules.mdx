# ArchUnit rule file

## Context

Emma, a payments developer in an online shop, needs to know whether an order was already saved. The quickest way is to give the Java class `Order` its own `OrderStore`. It's one import, it compiles, and it works.

## Problem

`Order` used to be plain Java. Now every test that creates one pulls in the database code. Import boundaries are easy to break from a new package, and nobody comments on one import. A year later the tests are too slow to run before a commit.

James, the staff engineer who designed the layers, could add a test for them. But a test the repository can edit is not the decision. Whoever is in a hurry changes the test.

## Before you start

`ipso check archunit` needs JDK 17 or newer on `PATH` and [the three jars](#evaluate-with-ipso) named on this page. Add `.ipso/build` as a test source root only if you run the test yourself.

## Solution

`engine: archunit` reads one JSON file named by `ref` and writes `ArchitectureTest.java`. Compile does not run a JVM. The check mode is stamped on the manifest and does not change the test. `target` is ignored the same way.

The generated class is `ipso.d<decision-id>.c<check-index>.ArchitectureTest`, with the decision id in lowercase. Every check can share `.ipso/build` as one test source root. The class imports the packages named in the file, skipping tests and jars, and runs one JUnit Jupiter test per rule.

The output below comes from the [`jvm` example](https://github.com/ipsofacto-io/examples/tree/main/jvm).

### 1. James: describe the layers

James's decision says that domain classes don't depend on web or persistence code. It points to a JSON file with the packages:

```yaml
checks:
  - engine: archunit
    ref: rules/archunit.json
```

The whole file is under [File](#file).

### 2. Emma: check the shortcut

Emma compiles the service as usual, then checks the compiled classes:

```bash
ipso compile
ipso check archunit target/classes --jars "$ARCHUNIT_JARS"
```

```text
domain-free-of-adapters: checks[0] (block): domain-not-to-adapters Method <com.acme.billing.domain.Order.store()> calls constructor <com.acme.billing.persistence.OrderStore.<init>()> in (Order.java:6)
domain-free-of-adapters: checks[0] (block): domain-not-to-adapters Method <com.acme.billing.domain.Order.store()> has return type <com.acme.billing.persistence.OrderStore> in (Order.java:0)
domain-free-of-adapters: checks[0] (block): layers Method <com.acme.billing.domain.Order.store()> calls constructor <com.acme.billing.persistence.OrderStore.<init>()> in (Order.java:6)
domain-free-of-adapters: checks[0] (block): layers Method <com.acme.billing.domain.Order.store()> has return type <com.acme.billing.persistence.OrderStore> in (Order.java:0)
```

One method breaks both rules of the file, twice each: it creates a store and it returns one. The command exits `1`.

### 3. Emma: turn the dependency around

`OrderStore` already has a method that takes an `Order`. Emma calls that one, and `Order` stays plain:

```text
domain-free-of-adapters: checks[0] (block): pass
```

The store knows about orders. Orders don't know about the store.

### File

`packages` is a list of concrete package names, such as `com.acme.billing`. ArchUnit imports each package and its subpackages.

`rules` is a list. A rule name is kebab-case and unique in the file. Two kinds are accepted.

A `forbidden` rule has `source_packages` and `forbidden_packages`. A class in a source package must not depend on a class in a forbidden package.

A `layers` rule has `layers`, an ordered list of `{name, packages}` from top to bottom. A layer may be accessed only by the layers above it. Dependencies outside the layers are ignored. A layer name is kebab-case and unique in that rule.

A package pattern is identifiers joined by `.` or `..`, with an optional `..` at either end. `com.acme.billing.domain..` matches that package and its subpackages. The `packages` list itself does not use `..`.

```json
{
  "packages": ["com.acme.billing"],
  "rules": [
    {
      "name": "domain-not-to-adapters",
      "type": "forbidden",
      "source_packages": ["com.acme.billing.domain.."],
      "forbidden_packages": ["com.acme.billing.web..", "com.acme.billing.persistence.."]
    },
    {
      "name": "layers",
      "type": "layers",
      "layers": [
        {"name": "web", "packages": ["com.acme.billing.web.."]},
        {"name": "persistence", "packages": ["com.acme.billing.persistence.."]},
        {"name": "domain", "packages": ["com.acme.billing.domain.."]}
      ]
    }
  ]
}
```

### Running the test

Add `.ipso/build` as a test source root and put ArchUnit 1.5.1 and JUnit Jupiter on the test classpath. The generated test does not use the ArchUnit JUnit engine. From the repository root, the compiled check for decision `<decision-id>` and check index `<index>` is `.ipso/build/<decision-id>/<index>/ArchitectureTest.java`.

### Evaluate with ipso

`ipso check archunit <classes-dir>... --jars <dir> [--env name] [--report file]` runs the compiled test for every in-force `archunit` check. Run `ipso compile` first, then build the project so the class directories exist.

`<classes-dir>` is a compiled class directory relative to the repository root, such as `target/classes` or `build/classes/java/main`. ipso copies only the `.class` files below it. Resource files next to the classes, such as `archunit.properties` or `archunit_ignore_patterns.txt`, are not read. The directory layout is kept, so the `DO_NOT_INCLUDE_TESTS` option that the test sets matches the same locations as in a native run. ipso filters nothing itself, and a named `target/test-classes` or `build/classes/java/test` imports as nothing and fails as `archunit-empty`. A symlink anywhere below a named directory fails the check. Naming `.` copies every `.class` file in the repository and keeps its path from the root, so ArchUnit does not find the packages and the check fails as `archunit-empty`. Name the class output directory.

`--jars` is a directory that holds the three jars in the table. ipso checks each sha256 and runs a copy of the verified bytes. The `install.sh` next to `jars.lock` under `internal/compiler/archunit/testdata/tool` downloads them from Maven Central into `lib/`.

| Jar | sha256 |
| --- | --- |
| `archunit-1.5.1.jar` | `a4dbfc51c90005ad6ac9967672a7efb43aa6928287a57238b28e60e0a75c5c6f` |
| `slf4j-api-2.0.19.jar` | `e91ff6d720609e7a194ffe758c3ed5c84e798617ae07b0a0f6a4fe229741b4bb` |
| `junit-platform-console-standalone-6.1.3.jar` | `e62b96ac475dbcde8599ea905d088f65d90778f86e259b856a49fa5c4ea256ec` |

`java` and `javac` come from `PATH` and must be JDK 17 or newer. The test is compiled with `--release 17`. Each check runs in its own JVM with 10 minutes for `javac` and the JVM together.

A rule that fails prints one line per ArchUnit violation: `<slug>: checks[N] (mode): <rule-name> <message>`. A tree with no class file under the imported packages, a rule whose `that()` selection matches no class, or a layers rule in which every layer matches no class, is an error and is never waived. A layers rule in which only some layers are empty reports one violation for each empty layer. `--report` writes counts and hashes only, never rule names or class names.

## Check the result

A rule that fails prints one line per ArchUnit violation and exits `1`. A tree with no class file under the imported packages is an error and is never waived.

## Limits

`target` is ignored. The check mode is stamped on the manifest and does not change the test. `--report` writes counts and hashes only, never rule names or class names.

ArchUnit checks which classes use which. It can't tell whether the layers are a good idea.

## Next

The class directories and the jar hashes are under [Evaluate with ipso](#evaluate-with-ipso). See a working ArchUnit check in the [`ipsofacto-io/examples` JVM example](https://github.com/ipsofacto-io/examples/tree/main/jvm).
