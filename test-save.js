const natural = require("natural");

const classifier = new natural.BayesClassifier();
classifier.addDocument("hello world", "greeting");
classifier.train();

classifier.save("test-model.json", (err) => {
  if (err) console.log("ERROR:", err);
  else console.log("MODEL SAVED!");
});
