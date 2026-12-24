# Writing relevance: what to do, and what not to do

Informative. A guide to writing the optional relevance object, which is [incubating](../incubating/relevance.md) and not part of v0.6 conformance. The rules are in that document; this page shows how to follow them. All examples are made up.

Relevance is optional. A notice that only says what changed is a complete notice, and plenty of vendors will use FYI for release notes and nothing more. When you add relevance, it gives the receiving agent the context a release note leaves out: what the change is for, when it's useful and when it isn't.

FYI doesn't care why you publish it or what you build on top of it. It only cares that the information helps the receiver decide.

**The test:** if the receiver reads it and decides no, did it still help them decide?

## Where to start

Each step is useful without the next one.

1. Publish plain, dated notices. For many changes, that's all a receiver needs.
2. Name exactly what changed, in the words of your own API docs ([Matching](../incubating/matching.md)).
3. Say who it's for, and who it isn't.
4. Only then think about notices for one customer.

## Before you write: six questions

1. What did we build this for?
2. What were customers doing before they had it?
3. When is it the wrong choice?
4. What would be true in the customer's own work when they need it? Can their agent check that?
5. What does it cost to use, including credits?
6. For one customer: what have they told us they're trying to do, and what will they need when they get there?

If you can't answer the first three, you aren't ready to write it. Go ask the people who built it and the customers who use it.

## Instead of this, say this

| Not this | What's wrong | This |
|---|---|---|
| Upgrade to batch processing by Friday and save 30%. | An offer and a deadline. It says nothing about what it's for. | Workloads that send long documents and do not need an answer the same day, such as overnight contract review. |
| The most powerful company data API on the market. | A claim nobody can check or use. | Any work that needs to know about a company: sales research, market research, learning more about existing customers. |
| Perfect for every team that wants to grow faster. | If it's for everyone, it helps no one decide. | Most accounts using it had been building a company record from several sources and merging the results. |
| *(nothing about where it doesn't fit)* | Leaves the customer to find out the hard way. | Not for: finding people or contact details. The record covers the company only. |
| This account is falling behind companies like it that already switched. | Pressure, and it hints at other customers. | Say what those customers use it for, in general, without comparing anyone. |
| This account needs the Growth plan. | A guess stated as a fact, and it names a plan instead of a need. | The account may be combining several sources to build each company record. If so, one lookup could replace them. *(labeled as a guess)* |
| Free to turn on! | Leaves out that using it costs credits. | No plan change is needed. Each lookup uses credits. |
| Version 2.3 is available. | Fine as a release note. As relevance, it says nothing yet. | Say what it's for, when it's useful and when it isn't. |

## Tell them before they need it

You don't have to wait until a customer needs something. The notice can say what needing it will look like, so the receiver can check again later.

A customer has said they plan to start calling customers in Mexico in the spring:

- **The notice says:** "The account's calls are in English today, so nothing changes now. Spanish transcription becomes useful when calls to customers in Mexico begin. It costs the same per minute as English."
- **What the agent can check:** a call with its language set to Spanish.
- **Not for:** calls that switch between English and Spanish.

The customer's agents know it exists, know when it matters, and can plan for it.

Write the summary so it stands on its own: what the thing does, what it requires and where it stops. A receiver may be choosing from the notice before anyone opens the docs.

## When it isn't relevance

- They're close to a limit or running out of credits: use usage_threshold.
- Something they hold is about to expire or renew: use expiration.
- Something they use is breaking or going away: use breaking_change, deprecation or removal, and say what it affects with [Matching](../incubating/matching.md).
- Offers, discounts and events: use another channel. They don't describe the change.
