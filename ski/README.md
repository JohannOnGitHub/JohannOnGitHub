This folder only exists on the workout-app branch (`claude/focused-sagan-b64hm0`).

The Vercel project **ski-base** builds from a `ski/` folder in this repo. Without this
folder, every push to the workout branch produced a failed ski-base preview build.
`vercel.json` here tells Vercel not to deploy this one branch to ski-base.
The real Ski Base app lives on its own branch and is not affected.
