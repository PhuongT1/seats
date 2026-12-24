# Written questions

## 1. Describe a time the requirements were unclear. What did you do?

The Seats brief said an attendee could cancel a spot, but it left one question open. How should the app recognize that person without a login? For this demo I chose to tie registrations to the browser that created them. That keeps signup short, but someone who loses their cookie cannot cancel from a different device. I documented that limit and would use a verified email link if cross-device access were needed.

## 2. Tell us about a time AI-generated code was wrong or risky. How did you catch it and what did you do?

In Seats, I opened the AI-generated event form in Chrome and could see the event cards through the dialog, inputs and submit button. The earlier tests could still click the controls, so they missed a problem that made the form hard to read. I shared a screenshot and asked Codex to check every submission state, including slow responses. We made the Tailwind configuration explicit and added browser assertions for the rendered colors and disabled buttons. I now ask for the rendered screen alongside the test result when reviewing AI-generated UI.

## 3. What is the fastest you have shipped something real? What did you skip or defer?

My previous teams worked in two-week sprints, usually delivering several features in each sprint. I can give that cadence more confidently than a personal record for a single feature, since the work and release schedule varied by project. I generally completed the agreed scope, even though some features took longer than others. I don’t recall a specific feature I had to cut to hit a fastest delivery time.

## 4. How do you keep quality high when AI makes it easy to produce a lot of code quickly?

I give the assistant project-specific rules and narrow the task to one change at a time. When I led frontend delivery, I organized our AI guidance around tasks such as investigation, feature work and refactoring so the team could reuse it. I review the result against the behavior a user should see and look for cases where a passing test could be misleading. For example, a successful signup tells me very little about whether two people can claim the final seat or whether one person can cancel another’s registration.

## Selected work

**Schumpeter 3.0 at Maincontents** — I worked across the frontend and backend of an entrepreneurship training platform. I built step-by-step deck workflows and Node.js/NestJS APIs for configuration, deck data and validation.

**KidZania** — I led seven frontend developers across customer booking and administration applications. My work included reusable forms, tables, permission-based actions and coordination with backend, design and QA.
