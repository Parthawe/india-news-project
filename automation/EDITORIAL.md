# Recurring brief publication

The daily collector builds up to 15 bilingual official-release pages from the
validated PIB batch. The headline remains in the language supplied by PIB.
The pages record the issuing ministry, date and canonical source. They use
the same headline and metadata permission as the public collection.

Separately, place approved original copy in
`editorial/briefs/YYYY-MM-DD-<slug>.json` in the public delivery repository.
Use an India calendar date and an unused lowercase slug. The input supplies
`slug`, `date`, `sources`, `en`, `hi` and `review`. Each source has
`id`, `origin`, `name` and `url`. An origin describes the provenance of
the examined evidence. A reprint, translation or outlet relying on the
same press release uses the same origin. Require at least two independently
originating records on different hosts. Check every factual statement
against its actual source and describe material limitations in the article.

Both language editions supply `topic`, `title`, `dek` and two to five
sections. Each section has a `heading`, `text` and a `sources` array of
evidence IDs. Review the English and Hindi wording against the evidence.
The review object contains `decision: "publish"`, an ISO timestamp in
`at`, a short evidence-check note and the SHA-256 `revision` from
`editorialRevision(brief)` in `publish-editorial.mjs`. Record the decision
for the exact reviewed copy. After any change to the story or evidence,
repeat review and recompute the revision.

For a local public checkout run both renderers before the site checks.

```sh
node automation/daily-news.mjs . --render-current
node automation/publish-editorial.mjs .
node quality/check-site.mjs .
```

Production renders validated pages and checks the result before saving the
generated archive or deploying. The newest approved dated article becomes
the lead when its date arrives. Previously published article URLs and
official-release paths remain stable. Skip release when the reporting
cannot establish the facts.

The separately hosted AI review queue keeps drafts and examined source
text private. An operator can use `scripts/review-news-draft.mjs` with
the existing token after the private Worker includes the draft endpoints.
The script does not create or approve a public brief.
