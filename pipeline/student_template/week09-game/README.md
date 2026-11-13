# Week 9 · In the Canopy

## Research question

Does visual obstruction affect reaction time and accuracy when identifying and responding to visual targets?

## Hypothesis

I predict that I will have lower accuracy and slower reaction times when responding to bananas under high-foliage conditions than under low-foliage conditions.

## Modifications

1. **Balanced randomized schedule:** The game presents 40 fruit trials: 20 bananas and 20 coconuts. The shuffled schedule is divided into four 10-trial level blocks. Each level has five low-foliage and five high-foliage trials, as well as five bananas and five coconuts. The banana/coconut counts within each foliage condition alternate across levels, so the full run contains 10 trials in each of the four foliage-by-fruit combinations.
2. **Foliage conditions and visibility score:** Low foliage uses occlusion 0.18 and high foliage uses 0.78. Each fruit trial records its condition and a 0–100 calculated visibility score. Higher values indicate easier designed viewing conditions. Other scene factors continue to use the game's depth, illumination, and size settings.
3. **CSV variables:** Each fruit row adds `foliage_condition` and `visibility_score` to the original trial data. The visibility score is `100 × (0.40 × (1 − occlusion) + 0.20 × depthVisibility + 0.20 × illumination + 0.20 × sizeVisibility)`. Depth visibility is 1 for near, 0.5 for mid, and 0 for deep. Size visibility maps the size range 0.45–1.8 to 0–1. The final score is rounded to two decimal places.

The original microphone, speech-recognition, response-classification, reaction-time, score, and feedback mechanics are retained. Lives still decrease for errors and are restored at level changes, but reaching zero no longer ends the run. The game ends after all 40 scheduled fruit trials so that the condition balance is recorded. Unprompted speech in the gaps is still logged as a `between` row; those rows have blank foliage and visibility values and do not count as fruit trials.

## Run the experiment

1. Open this folder in Visual Studio Code and start a local web server, such as the Live Server extension. Do not open `game.html` directly from the file system; microphone access requires `localhost` or HTTPS.
2. Open `game.html` in Chrome or Edge, allow microphone access, and check that the microphone indicator says **Mic live** and the voice meter responds.
3. Leave the scene settings unchanged during the run. Press **Start** and play all 40 fruit trials. Say “banana” only for a visible banana and stay silent for coconuts and the gaps.
4. After the game says **Run complete**, press **Save my data (CSV)**. Save `game-week09.csv` in this folder beside this README.

## Check the exported data

Open the CSV in a spreadsheet or text editor. Confirm the header includes `foliage_condition` and `visibility_score`. Fruit rows have a turn number; there should be 40 such rows, with 20 `low` and 20 `high`, 20 `go` and 20 `stop`, and 10 rows in each foliage-by-fruit combination. Each level should contain five rows for each foliage condition. Any additional rows with `kind=between` represent speech in a gap and are not scheduled fruit trials. Check that visibility scores are numeric and fall between 0 and 100. Do not treat practice or test runs as experimental results; play the study run yourself and report only the data you collected.

## Analysis note

Compare banana accuracy (`correct`) and recorded banana response times (`rt_ms`) between low and high foliage. Correct coconut withholds have no reaction time, so use them for no-go accuracy rather than RT. This is a small, single-participant run. Speech recognition and microphone timing can add measurement noise, and depth, illumination, size, and the game's faster later levels may also affect performance. Foliage is balanced across levels, but the other visual factors are randomized rather than held identical on every trial. The visibility score summarizes settings; it does not measure perceived visibility.

## Results

The completed dataset contained 40 fruit trials and 9 additional between-trial speech records. Fruit trials were evenly split by fruit (20 bananas and 20 coconuts) and foliage (20 low-foliage and 20 high-foliage trials). Banana accuracy was 4/10 (40%) under low foliage and 7/10 (70%) under high foliage. Coconut accuracy was 10/10 (100%) under low foliage and 9/10 (90%) under high foliage. Mean recorded banana reaction time was 833 ms under low foliage (4 recorded responses) and 994 ms under high foliage (8 recorded responses). These are descriptive results; no statistical significance was tested.

## Discussion

The prediction of lower banana accuracy under high foliage was not supported: accuracy was higher under high foliage (70%) than low foliage (40%). The prediction of slower banana responses under high foliage was descriptively supported: the mean recorded reaction time was 994 ms, compared with 833 ms under low foliage. Reaction-time means reflect only trials with recorded responses and should be interpreted cautiously. The small number of trials, the single participant, and possible variability in speech recognition limit how confidently these results can be generalized or attributed to foliage alone.

## AI disclosure

Codex assisted with game implementation. ChatGPT assisted with experiment planning, code review, and data interpretation.
