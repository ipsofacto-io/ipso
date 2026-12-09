import { loader } from "fumadocs-core/source";

import { docs } from "./docs";

export const source = loader({
  baseUrl: "/",
  source: docs.toFumadocsSource(),
});
