import { a } from "@fx/core";
import { util } from "@app/util";
import "./cycle-a";
import './typeonly';
import fs from "node:fs";
import external from "left-pad";
// import "./commented-out";
const text = "import './in-a-string'";
export function View() {
  const lazy = () => import("./lazy");
  const r = require("./required");
  const re = /["'`]\/\//.test(text);
  return <p>Don't break on this apostrophe, {a}</p>;
}
