"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

function loadDetectorFromIndex(indexPath) {
  const html = fs.readFileSync(indexPath, "utf8");
  const match = html.match(/\/\* DETECTOR_START \*\/([\s\S]*?)\/\* DETECTOR_END \*\//);
  if (!match) {
    throw new Error("Could not find DETECTOR_START/DETECTOR_END in " + indexPath);
  }
  const sandbox = {
    module: { exports: {} },
    exports: {},
    globalThis: {},
    console,
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(match[1], sandbox);
  const api = sandbox.module.exports && sandbox.module.exports.detectPitch
    ? sandbox.module.exports
    : sandbox.BassTunerYIN;
  if (!api || typeof api.detectPitch !== "function") {
    throw new Error("Detector API was not exported from index.html");
  }
  return api;
}

module.exports = { loadDetectorFromIndex };
