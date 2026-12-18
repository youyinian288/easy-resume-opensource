import assert from "node:assert/strict";
import test from "node:test";
import { initialResumeStateEn } from "../src/config/initialResumeData";
import { buildCleanPdfMetadata } from "../src/pdf/metadata";
import { ANONYMOUS_PDF_NAME, anonymizeResumeData } from "../src/utils/anonymizeResume";

test("anonymous PDF uses a neutral filename, metadata and redacted sections", () => {
  const resume = structuredClone(initialResumeStateEn);
  resume.title = "Alice Wu - CV";
  Object.assign(resume.basic, { name: "Alice Wu", title: "Engineer at Acme",
    altContactEmail: "alice@private.test", addressFurigana: "private address" });
  resume.experience = [{ id: "1", company: "Acme", position: "Engineer", date: "", details: "" }];
  resume.publications = [{ id: "p", authors: "Alice Wu, Another Author", highlightedAuthor: "Alice Wu",
    link: "https://private.test", title: "Paper", venue: "Acme", date: "", status: "", description: "", visible: true }];
  resume.customData = { other: [{ id: "c", title: "Alice Wu", subtitle: "Acme", dateRange: "",
    description: '<a href="https://private.test">Site</a> alice@private.test', visible: true }] };
  const safe = anonymizeResumeData(resume);
  const exported = JSON.stringify([ANONYMOUS_PDF_NAME, buildCleanPdfMetadata(safe),
    safe.basic, safe.publications, safe.customData]);
  assert.doesNotMatch(exported, /Alice Wu|private\.test|private address|Acme|Another Author/i);
  assert.equal(resume.publications[0].highlightedAuthor, "Alice Wu");
  assert.equal(resume.title, "Alice Wu - CV");
});
