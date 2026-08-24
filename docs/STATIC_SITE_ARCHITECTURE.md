# Static Site Architecture

The authoritative public-site implementation is `scripts/build-static-site.mjs`.
It builds the deployable `out/` directory directly from the approved public
data and assets. The checks in `scripts/check-static-output.mjs` validate that
generated output.

The repository also contains an older Next-style `app/` source tree. It is not
referenced by the build, test, or deployment scripts and is therefore not an
authoritative publication path. It is retained for now to avoid an unrelated
framework migration or deletion during the launch-foundation work.

Any later cleanup should first decide whether to remove the unused tree or
adopt it through a separately reviewed migration. Do not treat both paths as
live site implementations.
