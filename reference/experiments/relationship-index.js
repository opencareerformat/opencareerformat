"use strict";

// Shared by the isolated schema trial and read-only inspection. No validator dependencies.
const index = require("../schema-index.json");

module.exports = {
  ...index,
  idDefinitionPaths: [...index.idDefinitionPaths, { segments: ["narratives", "*"], group: "durable-item" }],
  referenceFields: {
    ...index.referenceFields,
    sourceArtifactIds: { ...index.referenceFields.sourceArtifactId, many: true },
  },
};
