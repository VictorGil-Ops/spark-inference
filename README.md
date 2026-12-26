# Spark Inference

**Your own AI crew on an NVIDIA DGX Spark. Coming soon.**

Spark Inference is a web control panel for an **NVIDIA DGX Spark (GB10)**. It
gets a local model running on the box with one button, and puts an agent
called **Sparky**, with a small crew, to work on it. Sparky chats with you,
takes on longer jobs, remembers what matters and reports back. Everything runs
on your own hardware; cloud models are optional and off unless you add one.

### [▶ Try the clickable demo](https://victorgil-ops.github.io/spark-inference/)

The demo is the real interface with sample data and nothing behind it: click
around the chat, the work board, the library and the settings. Nothing you do
there is saved or sent anywhere.

[![Chat with Sparky](docs/assets/chat.png)](https://victorgil-ops.github.io/spark-inference/)

## What it will do

- **Sparky:** chat with Sparky or a crew member (dev, research, assistant),
  steer a reply while it is being written, attach files, get results inline.
- **Work:** hand over a goal and follow it on a board: what is running, what
  needs you, what is done.
- **Library:** the reports, web portals and notes the crew delivers and keeps,
  plus the manuals.
- **System:** pick and launch models (vLLM, SGLang, llama.cpp, Ollama, NIM,
  TensorRT-LLM), backups, devices, credentials, Telegram, mail & calendar.

## Status

The app is in private testing on a real DGX Spark. The source code will be
published here when it is ready. To hear about it, watch this repository
(**Watch → Custom → Releases**).

The earlier proof of concept is still on the
[`legacy`](https://github.com/VictorGil-Ops/spark-inference/tree/legacy) branch.

Questions and ideas are welcome in
[**Issues**](https://github.com/VictorGil-Ops/spark-inference/issues).

---

Released under the [MIT License](LICENSE).
