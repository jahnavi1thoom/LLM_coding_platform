# LLM Coding Platform

LLM Coding Platform is a local, full-stack coding assistant prototype. It combines:

- A React chat interface for prompts and conversation history
- A FastAPI API that loads a fine-tuned TinyLlama model
- A LoRA training script for adapting TinyLlama to coding examples
- JSONL datasets for training and dataset regeneration

The included model is a LoRA adapter directory based on `TinyLlama/TinyLlama-1.1B-Chat-v1.0`, so the project can generate responses locally without a hosted LLM service.

## Features

- Interactive coding chat with React
- Markdown and fenced-code rendering
- Multiple in-browser conversation panels
- FastAPI `/ask` endpoint
- Command-line chat mode
- LoRA/PEFT fine-tuning script
- Small example datasets for Python and React coding prompts
- Dark, responsive chat workspace

## Repository layout

```text
LLM_coding_platform/
├── coding_LLM/
│   ├── api.py                        # FastAPI HTTP server
│   ├── chat.py                       # Terminal chat client
│   ├── train_phi2.py                 # LoRA fine-tuning script
│   ├── generate_dataset.py           # Generates expanded_dataset.jsonl
│   ├── coding_dataset.jsonl          # Small general coding examples
│   ├── expanded_dataset.jsonl        # Expanded factorial/palindrome examples
│   └── tinyllama-coding-model/       # Bundled adapter and tokenizer
│       ├── adapter_config.json
│       ├── adapter_model.safetensors
│       ├── tokenizer.json
│       └── checkpoint-4/             # Intermediate training checkpoint
└── coding-ai-ui/
    ├── package.json                  # React dependencies and scripts
    ├── public/                       # Static browser assets
    └── src/
        ├── App.js                    # Chat UI and API integration
        ├── App.css                   # Application styles
        └── index.js                  # React entry point
```

## Requirements

### Backend

- Python 3.10 or newer recommended
- PyTorch
- FastAPI
- Uvicorn
- Transformers
- PEFT
- Accelerate
- Datasets
- Safetensors

CPU inference works, but a CUDA-capable GPU significantly reduces response latency.

### Frontend

- Node.js 18 or newer recommended
- npm 9 or newer recommended

## Installation

Clone the repository and enter it:

```bash
git clone https://github.com/jahnavi1thoom/LLM_coding_platform.git
cd LLM_coding_platform
```

### 1. Set up the Python backend

Create and activate a virtual environment:

```bash
cd coding_LLM
python -m venv .venv
source .venv/bin/activate
```

Install the Python packages:

```bash
python -m pip install --upgrade pip
pip install torch fastapi uvicorn transformers peft accelerate datasets safetensors
```

On systems with an NVIDIA GPU, install the PyTorch build that matches your CUDA version. If no GPU is available, the CPU build is sufficient for a basic local demo.

### 2. Set up the React frontend

Open another terminal from the repository root:

```bash
cd coding-ai-ui
npm install
```

## Running the application

Run the API server first:

```bash
cd coding_LLM
source .venv/bin/activate
uvicorn api:app --host 127.0.0.1 --port 8000 --reload
```

The API prints startup information and loads `./tinyllama-coding-model` relative to the `coding_LLM` directory.

Then start the React app:

```bash
cd coding-ai-ui
npm start
```

Open the UI at `http://localhost:3000`. The React app sends prompts to `http://127.0.0.1:8000/ask`.

### Terminal-only mode

After activating the Python environment, run:

```bash
cd coding_LLM
python chat.py
```

Enter prompts directly in the terminal. Type `exit` to close the chat.

## API

### `POST /ask`

Accepts a JSON object containing a `prompt` and returns the generated text.

Request:

```json
{
  "prompt": "Write a Python function to reverse a string"
}
```

Response:

```json
{
  "response": "Generated coding answer"
}
```

Example with `curl`:

```bash
curl -X POST http://127.0.0.1:8000/ask \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Write a factorial function in Python"}'
```

FastAPI documentation is available while the server is running:

- Swagger UI: `http://127.0.0.1:8000/docs`
- OpenAPI schema: `http://127.0.0.1:8000/openapi.json`

The API allows CORS from all origins and is intended for local development.

## Model and generation settings

The API loads the bundled adapter and tokenizer with Transformers:

- Base model: `TinyLlama/TinyLlama-1.1B-Chat-v1.0`
- Adapter method: LoRA
- LoRA rank: `8`
- LoRA alpha: `16`
- LoRA dropout: `0.05`
- Target modules: `q_proj`, `v_proj`

Generation uses:

- API maximum new tokens: `350`
- Chat maximum new tokens: `200`
- Temperature: `0.2` in the API and `0.3` in the terminal chat
- Top-p: `0.9`
- Repetition penalty: `1.15` in the API and `1.1` in the terminal chat

The adapter directory is a smaller fine-tuned artifact; most runtime model weights are resolved from the base TinyLlama model configuration and local Hugging Face cache.

## Training

The training script is designed to run from `coding_LLM`:

```bash
cd coding_LLM
source .venv/bin/activate
python train_phi2.py
```

Despite the filename `train_phi2.py`, the script currently loads and fine-tunes:

```text
TinyLlama/TinyLlama-1.1B-Chat-v1.0
```

It loads `expanded_dataset.jsonl`, tokenizes examples with a maximum length of 128 tokens, and saves a PEFT/LoRA adapter to `./tinyllama-coding-model`.

Default training configuration:

| Setting | Value |
| --- | --- |
| Epochs | 1 |
| Batch size | 1 |
| Gradient accumulation | 2 effective steps |
| Learning rate | `2e-4` |
| Logging interval | 1 step |
| Checkpoint interval | 20 steps |

### Regenerating the dataset

Create `expanded_dataset.jsonl` from the small examples defined in `generate_dataset.py`:

```bash
cd coding_LLM
python generate_dataset.py
```

The script writes instruction/output pairs for factorial and palindrome prompts.

## Dataset format

Training and example JSONL files use one JSON object per line:

```json
{
  "instruction": "Write Python program for factorial",
  "input": "",
  "output": "def factorial(n):\n    if n == 0:\n        return 1\n    return n * factorial(n-1)"
}
```

`train_phi2.py` reads the `instruction` and `output` fields and does not currently consume the `input` field.

## Frontend behavior

The React interface:

- Starts with a new "React interview prep" conversation
- Keeps conversations only in React state; refresh resets chat history
- Creates a short prompt-based title for new chats
- Calls the backend for each message
- Renders assistant messages as Markdown
- Detects likely code output and applies fenced-code formatting
- Displays an error if the API is unavailable

The frontend is currently hard-coded to `127.0.0.1:8000/ask`. To use a different backend address, change `backendUrl` in `coding-ai-ui/src/App.js`.

## Building for production

Create an optimized React build:

```bash
cd coding-ai-ui
npm run build
```

The static output is written to `coding-ai-ui/build/`. This directory is ignored by Git.

Run the frontend test suite:

```bash
npm test
```

## Troubleshooting

### `uvicorn: command not found`

Activate the Python virtual environment and install Uvicorn:

```bash
source coding_LLM/.venv/bin/activate
pip install uvicorn
```

### The frontend cannot reach the backend

- Confirm the API is running on port `8000`
- Open `http://127.0.0.1:8000/docs`
- Confirm `coding-ai-ui/src/App.js` uses the correct API URL
- CORS is enabled by the backend for local development

### Model loading is slow or fails

- Confirm an internet connection is available the first time the TinyLlama base model is resolved
- Wait for Hugging Face downloads to finish
- Use a virtual environment with compatible `torch`, `transformers`, and `peft` versions
- For restricted or offline environments, pre-download the base model and configure the local cache

### `CUDA out of memory`

Use CPU inference, reduce training batch size or maximum sequence length, or use a machine with more GPU memory.

### The model gives repetitive or incomplete answers

Adjust `temperature`, `top_p`, `repetition_penalty`, or `max_new_tokens` in `coding_LLM/api.py` or `coding_LLM/chat.py`. Prompts containing clear instructions and requested languages usually produce better output.

## Known limitations

- The chat UI stores conversations in memory only
- There is no authentication or persistent database
- The API is configured for development and allows all CORS origins
- The dataset is small and may not generalize beyond its examples
- The implementation has no automated model quality evaluation
- The training script filename does not match the current base model
- Backend and frontend URLs are hard-coded for local use

## Future improvements

- Add environment-based frontend and backend configuration
- Persist conversations and add user authentication
- Add support for more programming languages and larger datasets
- Add model evaluation and safety tests
- Add Docker Compose setup
- Add streaming responses for faster perceived latency
- Add Python dependency and environment lock files
