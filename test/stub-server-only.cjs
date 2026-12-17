const Module = require("node:module");

const original = Module.prototype.require;
Module.prototype.require = function (id) {
  if (id === "server-only") return {};
  return original.apply(this, arguments);
};
