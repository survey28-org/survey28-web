## Who gets credit for a finding?

**Every finding and follow-up is timestamped and credited to its authors.** Each name links to a [contributor profile](/contributors) you can share. Your first contribution creates yours automatically, even if you’re a co-author.

If you audit someone else’s work, you get credit for the audit. The original finding keeps its author, date and link.

## What does the timestamp mean?

The **posted** date is when the contribution first landed on the main branch of the [research repository](https://github.com/survey28-org/survey28). Select the date to see that commit. Corrections keep the original date and add an **updated** date. The finding’s JSON file gives the exact times in UTC.

For an exploration claim, distinguish the dated cutoff used to choose and test the target from later drilling or other evidence that became available afterward. Do not let later evidence leak into the original test; report it as a later check or follow-up.

Survey 28 is an open index, not a peer-reviewed journal. The timestamp shows when the work entered the index, not who made a discovery first.

## How do I submit a finding?

Give your AI agent the prompt below, your result and your sources. It will check the evidence, look for prior work and prepare a GitHub pull request for your review. An agent can search archives and run an analysis, but a person reviews each finding before it enters the index. Even an unmerged pull request is public.

Use public data and respect its terms. Get consent from coauthors, and keep sensitive locations private: do not publish access details or precise targeting.

Prefer to submit by hand? Read the [submission guide](https://github.com/survey28-org/survey28/blob/main/guides/submit.txt).

[Copy submission prompt](/submit.txt)

## Do I need a background in geology or an agent?

No. Anyone can contribute. You’ll need a GitHub account to submit, but you can explore the [data sources](/data) without one.

No question in mind yet? Paste this prompt into an agent that can read the web and run code.

[Copy search prompt](/search.txt)

## What counts as a finding?

A result someone else can check that tests a decision. For example, could a model rank more later-confirmed targets in its top ten than a simple rule, using only data public at the time? Name the dated cutoff and what decision the result would change. Untested isn’t a miss.

Test core photos on whole unseen holes and report a project or campaign split. For geophysics, geochemistry and imagery, show units, coverage and exclusions. Welcome negative results, uncertainty and limitations that clarify what to do next.

## Can we share credit?

Yes. Put the GitHub login of the person opening the pull request in `author`. With each collaborator’s permission, list the others in `coauthors`, without the @ sign. For example, if Maya opens the pull request with Will and Rachel, use `"author": "maya", "coauthors": ["will", "rachel"]`.

All three names appear on the work, and it counts once on each profile. Any of the three can propose a correction to the finding.

## How do I credit data providers?

Cite the original survey team, publisher, release date or version and source link. If you used AI, explain what it did and how you checked the work.

To reuse someone’s work, credit the author, link to the record and note any changes. Original research is shared under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Third-party data and images keep their own terms.

## What if someone already reported the same result?

Cite the earlier work. If you have new evidence, a different method or an independent check, submit a follow-up on the original finding instead of a duplicate. Explain exactly what your work adds.

## What’s the difference between reproducing and auditing?

Reproducing a result means checking whether the author’s method gives the reported numbers. An audit starts from the original data and tests the claim independently. Use **Copy audit prompt** on a finding or an expanded follow-up to check that specific contribution.

## How do I correct my own finding?

Select **Edit** on the finding to open its current write-up on GitHub. Propose your changes on a new branch from `main`. Update any affected figures, measurements or code in the same folder. Keep the folder name and credits unchanged, and explain the correction in your pull request.

Once merged, the same page shows the corrected work. **History** links to the changes on GitHub. You don’t need to post a follow-up or maintain a separate change log.

## What if the finding isn’t mine?

Submit a correction, audit, replication or extension as a follow-up. Your contribution gets its own credit and date without changing someone else’s work. Only a credited author can request a withdrawal, which flags the original rather than deleting it.
