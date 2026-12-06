# Mobile Flashcards 👋

## Repo layout

```
apps/mobile   the Expo app (own package.json, yarn.lock, eas.json)
apps/web      the website: home page, deck maker and privacy policy (Astro, static)
packages/shared   code both use (the AI prompts); imported by alias, nothing to install
docs          plans and handoff notes
examples      sample decks
store-screenshots   Play Store images
```

The root holds shared tooling (prettier, knip) and `mobile:*` scripts that run in `apps/mobile`.

```bash
yarn install                      # root tools
yarn --cwd apps/mobile install    # the app
yarn mobile:start                 # run the app
yarn --cwd apps/web install && yarn web:dev   # the website
yarn mobile:test                  # app tests
yarn format:check && yarn knip    # repo-wide checks
```

## Deployment workflow

1. Build app

## Features

1. Peek answer
2. Show hint
3. Randomize questions

## To do

1. Allow forward and backward during quiz
2. Add customizable timer
3. Work on color theme
4. Display markdown
5. Include multiple choice questions
6. Implement update detection
7. Swipe right/left
8. Make question space scrollable vertically
9. Show high and average score for each quiz on home screen cards
10. Include difficulty levels
11. Do not show score save message when quiz is exited
