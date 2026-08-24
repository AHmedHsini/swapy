from __future__ import annotations

import os
import re
from decimal import Decimal
from typing import List, Literal, Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(
    title="Swapy Campus AI Service",
    description="Repair diagnostics, cost prediction, and conversational repair chatbot",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class DiagnosticRequest(BaseModel):
    deviceName: str
    problemDescription: str


class RepairAdvice(BaseModel):
    recommendation: str
    difficulty: Literal["low", "medium", "high"]
    safetyNotes: List[str]


class CostPrediction(BaseModel):
    repairCost: str
    resaleValue: str
    replacementCost: str


class ChatMessage(BaseModel):
    role: Literal["user", "assistant", "system"]
    content: str


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: List[ChatMessage] = Field(default_factory=list)
    deviceHint: Optional[str] = None


class ChatResponse(BaseModel):
    reply: str
    difficulty: Optional[Literal["low", "medium", "high"]] = None
    safetyNotes: List[str] = Field(default_factory=list)
    estimatedRepairCost: Optional[str] = None
    estimatedResaleValue: Optional[str] = None
    estimatedReplacementCost: Optional[str] = None
    suggestedAction: Optional[Literal["repair", "exchange", "donate", "replace", "ask_helper"]] = None
    provider: Literal["rules", "llm"] = "rules"


@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "service": "ai-service",
        "llmEnabled": bool(os.getenv("OPENAI_API_KEY")),
    }


def _analyze(text: str) -> RepairAdvice:
    steps = [
        "Document the symptoms before replacing parts.",
        "Check cables, ports, power source, and visible physical damage.",
        "Test with a known-good charger, cable, or computer when possible.",
    ]
    safety_notes = ["Disconnect power before opening or testing the device."]
    difficulty: Literal["low", "medium", "high"] = "medium"

    if any(k in text for k in ("arduino", "board", "usb", "ch340")):
        steps.extend(
            [
                "Try another USB *data* cable (not charge-only) and a different port.",
                "Check whether the board appears in Device Manager / `lsusb`.",
                "Reinstall the CH340/FTDI drivers only after physical checks pass.",
            ]
        )
        difficulty = "low"

    if any(k in text for k in ("raspberry", "pi", "sd card", "boot")):
        steps.extend(
            [
                "Reflash the SD card with Raspberry Pi Imager and a known-good image.",
                "Confirm the power supply can deliver enough current (official PSU preferred).",
                "Watch the ACT LED pattern — it often indicates SD or boot failures.",
            ]
        )

    if any(k in text for k in ("fan", "noise", "overheat", "laptop", "hot")):
        steps.extend(
            [
                "Power off and clean dust from vents with compressed air.",
                "Check whether fan noise changes under load (CPU stress).",
                "If grinding continues after cleaning, replace the fan assembly.",
            ]
        )

    if any(k in text for k in ("headphone", "earbud", "one side", "audio")):
        steps.extend(
            [
                "Test on another device to rule out the source.",
                "Inspect the cable/jack for bent pins or fraying.",
                "For wireless buds, reset the pairing and clean the charging contacts.",
            ]
        )
        difficulty = "low"

    if any(k in text for k in ("battery", "smoke", "burn", "swollen", "water")):
        difficulty = "high"
        safety_notes.append(
            "Stop using the item if you see swelling, smoke, burn marks, or liquid damage."
        )

    if any(k in text for k in ("esp32", "esp8266", "wifi module", "nodemcu")):
        steps.extend(
            [
                "Hold BOOT while plugging USB if the board is not enumerating.",
                "Confirm the correct COM port and USB-UART driver (CP210x/CH340).",
                "Flash with a known-good blink sketch before debugging sensors.",
            ]
        )
        difficulty = "low"

    if any(k in text for k in ("3d print", "3d printer", "ender", "filament", "nozzle")):
        steps.extend(
            [
                "Re-level the bed and clean the nozzle with the printer cold, then heat for a cold-pull if clogged.",
                "Dry filament if prints are stringy or under-extruding.",
                "Check that the PTFE tube is fully seated on Bowden setups.",
            ]
        )

    if any(k in text for k in ("calculator", "casio", "ti-84", "graphing")):
        steps.extend(
            [
                "Replace batteries and reseat them firmly.",
                "Reset using the model’s documented reset key combo (do not pry the case open).",
                "If the screen is blank but keys beep, the LCD contrast may be set too low.",
            ]
        )
        difficulty = "low"

    if any(k in text for k in ("projector", "hdmi", "monitor", "display")):
        steps.extend(
            [
                "Swap HDMI/VGA cable and try another input source.",
                "For projectors, check lamp hours / filter dust before assuming a hardware failure.",
                "Test the same cable on a known-good display.",
            ]
        )

        steps.extend(
            [
                "Clean the tip with a brass sponge while hot, then tin it immediately.",
                "Replace the tip if it is pitted or no longer wets with solder.",
                "Use flux and set temperature ~320–350°C for lead-free solder.",
            ]
        )
        difficulty = "low"

    return RepairAdvice(
        recommendation=" ".join(steps),
        difficulty=difficulty,
        safetyNotes=safety_notes,
    )


def _predict(text: str) -> CostPrediction:
    repair_cost = Decimal("8.00")
    resale_value = Decimal("18.00")
    replacement_cost = Decimal("35.00")

    elif any(k in text for k in ("esp32", "esp8266", "sensor", "arduino", "raspberry", "pi", "board")):
        repair_cost, resale_value, replacement_cost = (
            Decimal("5.00"),
            Decimal("18.00"),
            Decimal("28.00"),
        )
    elif any(k in text for k in ("3d print", "nozzle", "filament")):
        repair_cost, resale_value, replacement_cost = (
            Decimal("12.00"),
            Decimal("80.00"),
            Decimal("220.00"),
        )
    elif any(k in text for k in ("laptop", "macbook", "phone", "iphone")):
        repair_cost, resale_value, replacement_cost = (
            Decimal("35.00"),
            Decimal("120.00"),
            Decimal("400.00"),
        )
    elif any(k in text for k in ("headphone", "earbud")):
        repair_cost, resale_value, replacement_cost = (
            Decimal("6.00"),
            Decimal("12.00"),
            Decimal("45.00"),
        )

    if any(k in text for k in ("burn", "water", "broken screen", "swollen")):
        repair_cost *= Decimal("1.8")
        resale_value *= Decimal("0.6")

    return CostPrediction(
        repairCost=f"{repair_cost:.2f}",
        resaleValue=f"{resale_value:.2f}",
        replacementCost=f"{replacement_cost:.2f}",
    )


def _suggested_action(advice: RepairAdvice, costs: CostPrediction) -> str:
    repair = Decimal(costs.repairCost)
    replace = Decimal(costs.replacementCost)
    if advice.difficulty == "high" and repair > replace * Decimal("0.6"):
        return "exchange"
    if repair <= replace * Decimal("0.35"):
        return "repair"
    if advice.difficulty == "high":
        return "ask_helper"
    return "repair"


def _rules_chat(req: ChatRequest) -> ChatResponse:
    history_text = " ".join(m.content for m in req.history[-6:])
    text = f"{req.deviceHint or ''} {history_text} {req.message}".lower()
    msg = req.message.strip().lower()

    # Clarifying questions for vague input
    if len(msg.split()) < 4 and not any(
        k in text for k in ("arduino", "laptop", "phone", "pi", "headphone", "battery", "fan", "usb")
    ):
        return ChatResponse(
            reply=(
                "I can help — tell me a bit more:\n"
                "1. What device is it (e.g. Arduino, laptop, headphones)?\n"
                "2. What exactly happens (no power, not detected, overheating…)?\n"
                "3. When did it start?\n\n"
                "Example: “My Arduino Uno is not detected when I plug it in via USB.”"
            ),
            suggestedAction=None,
            provider="rules",
        )

    advice = _analyze(text)
    costs = _predict(text)
    action = _suggested_action(advice, costs)

    numbered = "\n".join(
        f"{i}. {s}" for i, s in enumerate(advice.recommendation.split(". "), start=1) if s.strip()
    )
    # clean trailing periods from split artifacts
    steps_block = "\n".join(
        f"{i}. {step.strip().rstrip('.')}"
        for i, step in enumerate(
            [s for s in re.split(r"(?<=\.)\s+", advice.recommendation) if s.strip()],
            start=1,
        )
    )

    decision = {
        "repair": "🔧 **Recommendation: repair first** — usually cheaper than buying new.",
        "exchange": "🔄 **Recommendation: exchange / spare parts** — repair cost is high vs replacement.",
        "donate": "🎁 Consider donating for parts if it is beyond economical repair.",
        "replace": "🆕 Replacement may be more economical — but check Tech Hub for reused options first.",
        "ask_helper": "🤝 **Ask a campus helper** — this looks tricky; post a help request in Community.",
    }[action]

    reply = (
        f"Here’s a focused diagnosis based on what you described:\n\n"
        f"{steps_block or numbered}\n\n"
        f"**Difficulty:** {advice.difficulty}\n"
        f"**Est. repair:** €{costs.repairCost} · **Resale if fixed:** €{costs.resaleValue} · "
        f"**Buy new:** €{costs.replacementCost}\n\n"
        f"{decision}\n\n"
        f"Safety: {' '.join(advice.safetyNotes)}\n\n"
        f"Want me to open a repair ticket, or should I suggest campus skills that can help?"
    )

    return ChatResponse(
        reply=reply,
        difficulty=advice.difficulty,
        safetyNotes=advice.safetyNotes,
        estimatedRepairCost=costs.repairCost,
        estimatedResaleValue=costs.resaleValue,
        estimatedReplacementCost=costs.replacementCost,
        suggestedAction=action,  # type: ignore[arg-type]
        provider="rules",
    )


def _llm_chat(req: ChatRequest) -> Optional[ChatResponse]:
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        return None

    try:
        import json
        import urllib.request

        base = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
        model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
        system = (
            "You are Swapy Campus AI Repair Assistant for university students. "
            "Help diagnose and repair devices (Arduino, Raspberry Pi, laptops, headphones, etc.). "
            "Give clear step-by-step guidance, safety warnings, and compare repair vs buy-new cost. "
            "Encourage reuse, repair, and asking skilled classmates. Keep replies concise and practical. "
            "Never invent dangerous electrical procedures."
        )
        messages = [{"role": "system", "content": system}]
        for m in req.history[-10:]:
            role = "assistant" if m.role == "assistant" else "user"
            messages.append({"role": role, "content": m.content})
        user_content = req.message
        if req.deviceHint:
            user_content = f"[Device hint: {req.deviceHint}]\n{req.message}"
        messages.append({"role": "user", "content": user_content})

        payload = json.dumps({"model": model, "messages": messages, "temperature": 0.4}).encode()
        http_req = urllib.request.Request(
            f"{base}/chat/completions",
            data=payload,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
            },
            method="POST",
        )
        with urllib.request.urlopen(http_req, timeout=45) as resp:
            data = json.loads(resp.read().decode())
        reply = data["choices"][0]["message"]["content"]
        advice = _analyze(f"{req.deviceHint or ''} {req.message}".lower())
        costs = _predict(f"{req.deviceHint or ''} {req.message}".lower())
        return ChatResponse(
            reply=reply,
            difficulty=advice.difficulty,
            safetyNotes=advice.safetyNotes,
            estimatedRepairCost=costs.repairCost,
            estimatedResaleValue=costs.resaleValue,
            estimatedReplacementCost=costs.replacementCost,
            suggestedAction=_suggested_action(advice, costs),  # type: ignore[arg-type]
            provider="llm",
        )
    except Exception:
        return None


@app.post("/analyze-repair", response_model=RepairAdvice)
def analyze_repair(req: DiagnosticRequest):
    return _analyze(f"{req.deviceName} {req.problemDescription}".lower())


@app.post("/predict-cost", response_model=CostPrediction)
def predict_cost(req: DiagnosticRequest):
    return _predict(f"{req.deviceName} {req.problemDescription}".lower())


@app.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    llm = _llm_chat(req)
    if llm:
        return llm
    return _rules_chat(req)
