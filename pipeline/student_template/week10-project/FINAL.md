# Final project · due Wednesday 2 December 2026

**Weight:** 35% of the course. Individual. Self as participant by default.
Instructions and marks: https://kylemath.github.io/Psych302-305-KyleMathewson/project.html#final

This file is the checklist — there is no separate template to copy. Build
around the page and prediction you started in `CHECKIN.md` (same folder).
This is a **project**, not a registrar-scheduled exam. The last class
meeting is a short in-class presentation of your page; that talk is one
component of the 35%.

**Name:** Ahmad Youssef

## Page
`index.html` — the working browser experiment page in this folder.

## Prediction
My original midterm proposal was a Stroop-style colour-identification experiment investigating interference between word meaning and ink colour. I predicted slower responses when the word meaning and ink colour conflicted than when they matched. I expanded the project into two forms of visual interference so I could compare how conflicting visual information affects response speed and accuracy across different tasks. For both final tasks, I expected incongruent trials to produce slower reaction times and potentially lower accuracy than congruent trials.

## Result
### Scored-trial results

I implemented a browser-based Cognitive Interference Laboratory with two tasks: picture–word interference, in which participants identify the pictured animal while ignoring the written word, and arrow flanker interference, in which they identify the middle arrow’s direction while ignoring the surrounding arrows. Each task has practice trials and 20 scored trials, with congruent and incongruent conditions balanced. The experiment records keyboard responses, measures reaction time, scores accuracy, awards points, summarizes results, displays graphs, and exports trial data to CSV.

The experiment is implemented and has completed a full test run. The CSV contains 48 trial records: 8 practice and 40 scored. I independently checked the data and calculations against the results displayed by the webpage. The project is now at the final-report, evidence, and GitHub-submission stage.

Reaction-time means use correct scored responses only. The difference is the incongruent mean minus the congruent mean.

| Task | Accuracy | Congruent mean RT | Incongruent mean RT | Difference |
|---|---:|---:|---:|---:|
| Picture–word | 15/20 (75%) | 866.8 ms (n=9) | 663.8 ms (n=6) | −202.9 ms |
| Arrow flanker | 10/20 (50%) | 444.0 ms (n=5) | 503.6 ms (n=5) | +59.6 ms |

Across both tasks, 25/40 scored trials were correct (62.5%), and the participant earned 250/400 performance points. The arrow flanker task followed the predicted interference pattern, with slower responses in incongruent trials. The picture–word task showed the opposite reaction-time pattern, with faster mean responses in incongruent trials.

The final-results screen in `index.html` includes a reaction-time comparison graph. Its four bars compare the congruent and incongruent correct-trial means for the two tasks shown above.

## Limitation
This was one participant’s run, with 40 scored trials, so the results describe this run and cannot be generalized to other people. The 21 ms arrow-flanker response and 66 ms picture–word response were unusually short. Their cause cannot be determined from the available data; they may reflect anticipatory responses or timing/input issues. Both observations were retained in the CSV and included in the reported means. The reaction-time patterns should therefore be interpreted cautiously.

## What changed and what is next
The original Stroop-style colour-identification experiment became two tasks: picture–word interference and arrow flanker interference. I made this change to explore how conflicting visual information affects reaction time and accuracy across two cognitive tasks. The scored results showed slower incongruent responses in the arrow flanker task but faster incongruent responses in the picture–word task, so the original prediction was only partially supported. These results come from one participant and should be interpreted cautiously. Next, I will finalize and verify the project files in GitHub, ensure the CSV and graph are included, and prepare my three-minute class presentation.

## Data
`cognitive-interference-trials.csv`

## AI disclosure
- **Used tonight:** No Copilot; I used ChatGPT and OpenAI Codex.
- **What I asked** (one sentence): I asked ChatGPT and OpenAI Codex for help brainstorming and designing the experiment, writing and debugging code, reviewing results, and preparing this report.
- **What I kept:** Suggestions that helped develop the two-task experiment, interface, data recording, and analysis.
- **What I changed:** I changed the original Stroop proposal to picture–word and arrow flanker tasks, specified the keyboard controls, refined the visual design, and tested the implementation.

## Last class meeting · 2 December
A 3-minute presentation of this page. Everyone presents; that talk is 5 of the
35 points.

## Allowed tools
Something already taught: simple or choice RT, the inventory, a
two-condition comparison, a short report built from your existing files, or
a browser game that studies a question (no new libraries). Not required: a
partner, classmate data, or a statistical test beyond descriptives you can
explain.
