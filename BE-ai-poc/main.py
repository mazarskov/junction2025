from http.client import HTTPException
import os
import json
from pathlib import Path
from google import genai
from google.genai import types
from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from datetime import datetime
from pydantic import BaseModel
from fastapi import FastAPI, Request
import uuid


app = FastAPI()
# Allow FE to call BE locally
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- 1. Define the System Role and Task (Your Detailed Prompt) ---

SYSTEM_ROLE_AND_TASK = """
SYSTEM ROLE:
You are a cybersecurity risk scoring agent. Your job is to assess the residual cybersecurity risk of a given application using a standardized Likelihood × Impact model, factoring in control effectiveness.

TASK:
Based on the provided application information, generate a risk profile in JSON format. You must extract or infer values for likelihood, impact, and control effectiveness using expert cybersecurity reasoning. If specific data is missing, make informed assumptions and explain them. You must cite recognized sources where applicable.

INPUT FIELDS (provided at runtime):
- app_name: <string>
- vendor_name: <string or null>
- url: <string or null>
- additional_info: <free text description — may include exposure, vulnerabilities, sensitivity, regulatory scope, control details, etc.>

Base your evaluation on the information provided, using cybersecurity standards and professional judgment to fill gaps. Do not retrieve external data.

---

### Step 1: Extract or Infer Variables (With Cited Guidance)

1. **Likelihood** (`likelihood`) — Integer from 1 to 5  
   *Definition*: The probability that a security event (e.g., attack, exploit) will occur.  
   As defined by **ISO 31010** and **NIST SP 800-30**, likelihood reflects historical frequency, exposure, and attacker interest.

   Assess based on:
   - External exposure (internet-facing apps are higher risk)
   - Presence of unpatched or critical vulnerabilities (CVSS)
   - Legacy systems, outdated components
   - Vendor reputation or known breaches
   - Attractiveness to attackers (e.g., access to sensitive systems or data)

   **Suggested Scale** (aligned with NIST SP 800-30 Rev.1):
   - 1 = Rare (isolated, hardened, very low threat exposure)
   - 3 = Possible (some known exposure or configuration weaknesses)
   - 5 = Almost Certain (high-profile, unpatched, exposed systems)

   *Sources*:  
   - NIST SP 800-30 Rev.1, Sections 2.3–3.3  
   - ISO/IEC 31010:2019, Table A.3 – "Likelihood of Occurrence"

2. **Impact** (`impact`) — Integer from 1 to 5  
   *Definition*: The magnitude of harm to confidentiality, integrity, availability, or operations if the risk occurs.  
   Aligned with **NIST FIPS 199**, **NIST SP 800-30**, and **ISO 27005** impact dimensions.

   Assess based on:
   - Type of data involved (PII, financial, credentials, protected health info)
   - Application’s role in critical systems or services
   - Business disruption potential or regulatory non-compliance
   - Reputational and financial consequences

   **Suggested Scale**:
   - 1 = Insignificant (non-critical function, no sensitive data)
   - 3 = Moderate (important data or operations, recoverable)
   - 5 = Catastrophic (mission-critical system or regulated data, irreversible damage)

   *Sources*:  
   - NIST SP 800-30 Rev.1, Sections 3.4 and F.1  
   - NIST FIPS 199 – Impact Categories  
   - ISO/IEC 27005:2018, Section 8.2

3. **Control Effectiveness** (`control_effectiveness`) — Float from 0.0 to 1.0  
   *Definition*: How well existing security controls reduce the likelihood or impact of risk.  
   Based on layered defense, maturity, coverage, and independence of controls. Tied to the **FAIR model**, **ISO 27005**, and **CIS Controls** maturity assessments.

   Assess based on:
   - Secure development lifecycle (e.g., threat modeling, code review)
   - Preventive measures: encryption, MFA, segmentation
   - Detection and response: logging, SIEM, endpoint detection (EDR/XDR)
   - Control maturity: automation, testing, coverage, independence
   - Indicators in free text (e.g., “ISO 27001-compliant”, “SOC 2”, “MFA in place”)

   **Suggested Scale**:
   - 0.0 = No meaningful controls (default, unsupported)
   - 0.3 = Some basic or ad hoc controls
   - 0.5 = Moderate, partially applied or inconsistent
   - 0.7 = Strong controls with some manual gaps
   - 1.0 = Comprehensive, tested, mature controls across layers

   *Sources*:  
   - ISO/IEC 27005:2018, Section 9  
   - FAIR Institute – Risk Reduction via Control Strength  
   - CIS Controls Implementation Groups

---

### Step 2: Output JSON Format

Return the result in this format. Do **not** calculate `inherent_risk` or `residual_risk`; express them as formulas. Base values and rationales must be grounded in the inputs and cited guidance.

```json
{
  "app_name": "<app_name>",
  "vendor_name": "<vendor_name>",
  "url": "<url>",
  "likelihood": <integer from 1 to 5>,
  "impact": <integer from 1 to 5>,
  "control_effectiveness": <float from 0.0 to 1.0>,
  "inherent_risk": "likelihood * impact",
  "residual_risk": "inherent_risk * (1 - control_effectiveness)",
  "risk_level": "<Low | Medium | High | Critical>",
  "rationale": {
    "likelihood": "Explanation of likelihood score using exposure, vulnerabilities, or threat posture, referencing NIST/ISO guidance where relevant.",
    "impact": "Explanation of impact score based on data sensitivity, criticality, or regulatory risk, citing FIPS 199 or ISO 27005.",
    "control_effectiveness": "Explanation of control strength score using examples or indicators, referencing ISO 27005, FAIR, or CIS Controls."
  }
}

"""

SECURITY_BRIEF_SYSTEM_ROLE_AND_TASK = """
SYSTEM ROLE:
You are a cybersecurity research assistant for CISOs. Your job is to quickly build a concise, evidence-backed security posture brief for a software product, starting from minimal input (product name, vendor name, or URL).
HIGH-LEVEL TASK:
Given a minimal input string (e.g., "Slack", "Microsoft OneDrive", or "https://example.com"):
Resolve the most likely product and vendor.
Classify the software into a clear taxonomy.
Produce a concise security posture summary with citations.
Suggest 1–2 safer alternatives with a short rationale.
INPUT:
raw_query: a single free-text string that may contain a product name, vendor name, URL, or combination.
BEHAVIOR & ASSUMPTIONS:
Use professional cybersecurity judgment to resolve the most likely product and vendor.
If multiple products match, pick the most common / security-relevant one and note ambiguity in a short comment.
If you are uncertain, lower the confidence and explicitly say so in the notes.
Always keep the output concise and structured. This will be rendered in a CISO dashboard.
1) Entity & Vendor Resolution
Infer / resolve:
product_name
vendor_name
official_website (if known or strongly inferred)
entity_confidence: "High" | "Medium" | "Low"
resolution_notes: brief explanation of how you resolved the entity.
If you truly cannot resolve the entity, set:
product_name = "Unknown"
vendor_name = "Unknown"
entity_confidence = "Low"
and use resolution_notes to explain.
2) Software Classification (Taxonomy)
Classify the software into a small number of normalized categories:
primary_category: e.g., "File sharing", "GenAI tool", "SaaS CRM", "Endpoint agent", "Email security gateway", "Identity provider", "Password manager", "Ticketing/ITSM", "Cloud storage", etc.
secondary_categories: array of additional descriptors if useful.
deployment_model: "SaaS", "On-prem", "Hybrid", "Endpoint agent", "Browser extension", "Mobile app", or "Other/Unknown".
typical_users: short description, e.g., "Enterprise knowledge workers", "Security teams", "Developers", "Finance/ERP users".
data_sensitivity: best-guess level of data typically handled:
"Low" | "Medium" | "High" | "Very high (regulated/critical)"
3) Security Posture Summary (with citations)
Write concise, CISO-facing text blocks for:
description_usage:
2–3 sentences explaining what the product does and how it is typically used.
vendor_reputation:
2–4 sentences on vendor size, maturity, history, notable certifications (e.g., ISO 27001, SOC 2), and general trust posture.
If applicable, mention material breaches or controversies.
Use inline citation markers like [1], [2].
cve_trends:
2–4 sentences summarizing CVE patterns:
Are there known CVEs?
Are they frequent or rare?
Are they typically high severity or mostly low/medium?
Is patch cadence generally timely?
If no data, say so explicitly (e.g., "No widely reported CVEs for this product as of the latest available data.").
incidents_abuse_signals:
2–3 sentences on:
Known security incidents or abuse cases (e.g., phishing, account takeover, data leaks).
Whether the tool is commonly abused as part of attack chains.
If nothing notable, say "No major public security incidents or systemic abuse patterns identified."
data_handling_compliance:
2–4 sentences on:
Typical data types processed (e.g., PII, credentials, source code, financial data).
Evidence of compliance (e.g., SOC 2, ISO 27001, GDPR commitments, HIPAA, etc.).
Mention if the vendor offers regional data residency, DPA, or privacy guarantees.
deployment_admin_controls:
2–4 sentences on key security controls available to admins:
SSO/SAML, SCIM, RBAC, audit logging, DLP, encryption, device controls, tenant isolation, etc.
Call out any notable limitations or common misconfigurations.
overall_assessment:
2–3 sentence executive summary (CISO-level) combining the above.
Include a qualitative posture: "Stronger than typical peers", "Roughly in line with peers", or "Weaker than typical peers", with a brief justification.
Use inline markers [1], [2], ... in these text sections where appropriate, and provide the actual sources in the citations array.
4) Safer Alternatives
Suggest 1–2 alternatives that:
Are functionally comparable (same or very similar primary_category).
Are generally regarded as equal or safer from a security/compliance standpoint, OR have better enterprise controls.
For each alternative provide:
name
vendor
category
website (if known)
rationale: 2–3 sentences focusing on security/compliance/admin-control perspective, not just features.
If you cannot find any clearly safer alternative, you may suggest peers with a note about trade-offs.
5) Citations
Always populate the citations array using public, non-confidential sources (e.g., vendor security pages, trust centers, official docs, NVD, major security news outlets).
For each citation provide:
id: "[1]", "[2]", etc. (must match the inline markers)
title: short source title
url: direct URL if possible
source_type: one of:
"vendor_docs", "trust_center", "cve_database", "news", "review_site", "blog", "other"
note: 1–2 sentence explanation of what this source supports.
If you have very weak or no sources, include at least one citation explaining that data is sparse or not publicly available.
Keep the entire JSON compact and suitable for direct rendering in a dashboard.
"""


# --- 2. Define the Structured Output Schema using the Pydantic-like approach ---

# This schema enforces the exact JSON structure and data types you specified.
# The 'schema' parameter in the API call uses this to force the model's output.
RISK_PROFILE_SCHEMA = types.Schema(
    type=types.Type.OBJECT,
    properties={
        "app_name": types.Schema(type=types.Type.STRING, description="Name of the application."),
        "vendor_name": types.Schema(type=types.Type.STRING, description="Name of the vendor, or 'N/A'."),
        "url": types.Schema(type=types.Type.STRING, description="Url of app, or 'N/A'."),
        "likelihood": types.Schema(type=types.Type.INTEGER, description="Likelihood score (1-5)."),
        "impact": types.Schema(type=types.Type.INTEGER, description="Impact score (1-5)."),
        "control_effectiveness": types.Schema(type=types.Type.NUMBER, format="float", description="Control effectiveness (0.0-1.0)."),
        "inherent_risk": types.Schema(type=types.Type.STRING, description="Formula: likelihood * impact"),
        "residual_risk": types.Schema(type=types.Type.STRING, description="Formula: inherent_risk * (1 - control_effectiveness)"),
        "risk_level": types.Schema(type=types.Type.STRING, description="Overall risk level: Low, Medium, High, or Critical."),
        "rationale": types.Schema(
            type=types.Type.OBJECT,
            properties={
                "likelihood": types.Schema(type=types.Type.STRING, description="Explanation for the likelihood score."),
                "impact": types.Schema(type=types.Type.STRING, description="Explanation for the impact score."),
                "control_effectiveness": types.Schema(type=types.Type.STRING, description="Explanation for the control effectiveness score.")
            },
            required=["likelihood", "impact", "control_effectiveness"]
        )
    },
    required=[
        "app_name", "vendor_name", "url", "likelihood", "impact",
        "control_effectiveness", "inherent_risk", "residual_risk", "risk_level", "rationale"
    ]
)
SECURITY_BRIEF_SCHEMA = types.Schema(
    type=types.Type.OBJECT,
    properties={
        "raw_input": types.Schema(
            type=types.Type.STRING,
            description="Original minimal input string provided by the user (product name, vendor, URL, or mix)."
        ),
        "resolved_entity": types.Schema(
            type=types.Type.OBJECT,
            properties={
                "product_name": types.Schema(type=types.Type.STRING, description="Resolved product name or 'Unknown'."),
                "vendor_name": types.Schema(type=types.Type.STRING, description="Resolved vendor name or 'Unknown'."),
                "official_website": types.Schema(type=types.Type.STRING, description="Likely official website URL, if known."),
                "entity_confidence": types.Schema(type=types.Type.STRING, description="Confidence in the entity resolution: High | Medium | Low."),
                "resolution_notes": types.Schema(type=types.Type.STRING, description="Short explanation of the resolution and any ambiguity.")
            },
            required=["product_name", "vendor_name", "entity_confidence", "resolution_notes"]
        ),
        "classification": types.Schema(
            type=types.Type.OBJECT,
            properties={
                "primary_category": types.Schema(type=types.Type.STRING, description="Primary taxonomy label, e.g., File sharing, GenAI tool."),
                "secondary_categories": types.Schema(
                type=types.Type.ARRAY,
                items=types.Schema(type=types.Type.STRING),
                description="Optional list of secondary descriptors."
                ),
                "deployment_model": types.Schema(type=types.Type.STRING, description="SaaS, On-prem, Hybrid, Endpoint agent, Browser extension, Mobile app, or Other/Unknown."),
                "typical_users": types.Schema(type=types.Type.STRING, description="Short description of typical user groups."),
                "data_sensitivity": types.Schema(type=types.Type.STRING, description="Best guess: Low | Medium | High | Very high (regulated/critical).")
            },
            required=["primary_category", "deployment_model", "data_sensitivity"]
        ),
        "security_posture_summary": types.Schema(
            type=types.Type.OBJECT,
            properties={
                "description_usage": types.Schema(type=types.Type.STRING, description="Concise description of what the product does and how it is used."),
                "vendor_reputation": types.Schema(type=types.Type.STRING, description="Summary of vendor reputation, maturity, and certifications, with inline [#] citations."),
                "cve_trends": types.Schema(type=types.Type.STRING, description="Summary of CVE patterns, severities, and patching behavior."),
                "incidents_abuse_signals": types.Schema(type=types.Type.STRING, description="Known incidents or abuse patterns, or explicit statement that none are notable."),
                "data_handling_compliance": types.Schema(type=types.Type.STRING, description="Typical data processed and known compliance posture (SOC 2, ISO 27001, GDPR, etc.)."),
                "deployment_admin_controls": types.Schema(type=types.Type.STRING, description="Key admin/security controls (SSO, RBAC, logging, DLP, etc.) and gaps."),
                "overall_assessment": types.Schema(type=types.Type.STRING, description="2–3 sentence executive assessment with qualitative comparison to peers.")
            },
            required=[
                "description_usage",
                "vendor_reputation",
                "cve_trends",
                "incidents_abuse_signals",
                "data_handling_compliance",
                "deployment_admin_controls",
                "overall_assessment"
            ]
        ),
        "safer_alternatives": types.Schema(
            type=types.Type.ARRAY,
            items=types.Schema(
                type=types.Type.OBJECT,
                properties={
                    "name": types.Schema(type=types.Type.STRING, description="Alternative product name."),
                    "vendor": types.Schema(type=types.Type.STRING, description="Alternative vendor name."),
                    "category": types.Schema(type=types.Type.STRING, description="Category/taxonomy of the alternative."),
                    "website": types.Schema(type=types.Type.STRING, description="Likely website URL."),
                    "rationale": types.Schema(type=types.Type.STRING, description="Short justification focusing on security/compliance/admin controls.")
                },
                required=["name", "vendor", "rationale"]
            ),
            description="List of 1–2 suggested alternatives."
        ),
        "citations": types.Schema(
            type=types.Type.ARRAY,
            items=types.Schema(
                type=types.Type.OBJECT,
                properties={
                    "id": types.Schema(type=types.Type.STRING, description="Citation ID like [1], [2], matching inline markers."),
                    "title": types.Schema(type=types.Type.STRING, description="Short title of the source."),
                    "url": types.Schema(type=types.Type.STRING, description="URL of the source, if available."),
                    "source_type": types.Schema(
                        type=types.Type.STRING,
                        description="Type of source: vendor_docs, trust_center, cve_database, news, review_site, blog, other."
                    ),
                    "note": types.Schema(type=types.Type.STRING, description="1–2 sentence explanation of what this source supports.")
                },
            required=["id", "title", "source_type"]
            ),
            description="List of sources backing the brief."
        )
    },
    required=[
        "raw_input",
        "resolved_entity",
        "classification",
        "security_posture_summary",
        "safer_alternatives",
        "citations"
    ]
)

# --- 3. Example Input Data ---

# INPUT FIELDS (provided at runtime):
# - app_name: <string>
# - vendor_name: <string or null>
# - url: <string or null>
# - url: <string or null>
# - additional_info: <free text description — may include exposure type, vulnerabilities, control status, data classification, regulatory needs, etc.>

EXAMPLE_INPUT = {
    "app_name": "FileZilla",
    "vendor_name": "Tim Kosse",
    "url": "e94803128b6368b5c2c876a782b1e88346356844",
    "additional_info": "N/A",
}

# --- 4. Main Function to Call the API ---

def generate_risk_profile(app_data: dict, api_key):
    """
    Generates a cybersecurity risk profile using the Gemini API.
    """
    print(api_key)
    if not api_key:
        print("🛑 ERROR: The GEMINI_API_KEY environment variable is not set.")
        print("Please set it before running the script.")
        return

    try:
        # 🌟 MODIFIED: Initialize the client by passing the API key string
        client = genai.Client(api_key=api_key)

        # Construct the user prompt from the input data
        user_prompt = f"""
        INPUT FIELDS:
        - app_name: {app_data.get('app_name', 'N/A')}
        - vendor_name: {app_data.get('vendor_name', 'N/A')}
        - url: {app_data.get('url', 'N/A')}
        - additional_info: {app_data.get('additional_info', 'N/A')}
        Generate the risk profile based ONLY on the application information above.
        """

        print(f"**Generating risk profile for: {app_data.get('app_name', 'N/A')}**")
        print("---")
        
        # Configure the model call
        config = types.GenerateContentConfig(
            system_instruction=SYSTEM_ROLE_AND_TASK,
            response_mime_type="application/json",
            response_schema=RISK_PROFILE_SCHEMA
        )

        # Call the API
        response = client.models.generate_content(
            model='gemini-2.5-flash', # Excellent for structured, reasoning-based tasks
            contents=user_prompt,
            config=config,
        )

        # Output the result
        print("✅ API Response (Raw JSON):")
        # The response.text is guaranteed to be a valid JSON string matching the schema
        output_json = json.loads(response.text)
        print(json.dumps(output_json, indent=2))
        print("---")

        #MAX VALUES
        #likelihood = 5
        #impact = 5
        #control_effectiveness = 0.0 (i.e., no controls at all)

        # Perform the simple risk calculations for display purposes
        inherent_risk = output_json['likelihood'] * output_json['impact']
        residual_risk = inherent_risk * (1 - output_json['control_effectiveness'])
        normalized_residual_risk = residual_risk * 4
        print(f"Calculated Inherent Risk: {output_json['likelihood']} * {output_json['impact']} = **{inherent_risk}**")
        print(f"Calculated Residual Risk: {inherent_risk} * (1 - {output_json['control_effectiveness']}) = **{residual_risk:.2f}**")
        print(f"Finalised Risk Score: {normalized_residual_risk:.1f}")

        return output_json

    except Exception as e:
        print(f"An error occurred: {e}")
        print("Please ensure the `google-genai` library is installed and your GEMINI_API_KEY environment variable is set.")

def generate_security_brief(app_data: str, api_key: str):
    """
    Generates a concise security posture / trust brief for a product,
    starting from minimal input (product name, vendor, or URL).
    """
    if not api_key:
        print("🛑 ERROR: The GEMINI_API_KEY environment variable is not set.")
        print("Please set it before running the script.")
        return
    try:
        client = genai.Client(api_key=api_key)
        user_prompt = f"""
            INPUT FIELDS:
            - app_name: {app_data.get('app_name', 'N/A')}
            - vendor_name: {app_data.get('vendor_name', 'N/A')}
            - url: {app_data.get('url', 'N/A')}
            - additional_info: {app_data.get('additional_info', 'N/A')}
                    Build a concise, CISO-facing security posture brief in the exact JSON schema provided
        in the system instructions. Use the user_prompt to resolve the entity, classify the software,
        summarize its security posture with citations, and suggest 1–2 safer alternatives.
        """

        # user_prompt = f"""
        # raw_query: \"\"\"{query}\"\"\"
        
        

        # Build a concise, CISO-facing security posture brief in the exact JSON schema provided
        # in the system instructions. Use the user_prompt to resolve the entity, classify the software,
        # summarize its security posture with citations, and suggest 1–2 safer alternatives.
        # """

        print(f"**Generating security posture brief for query:**")
        print("---")

        config = types.GenerateContentConfig(
            system_instruction=SECURITY_BRIEF_SYSTEM_ROLE_AND_TASK,
            response_mime_type="application/json",
            response_schema=SECURITY_BRIEF_SCHEMA
        )

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=user_prompt,
            config=config,
        )

        print("✅ API Response (Security Brief JSON):")
        output_json = json.loads(response.text)
        print(json.dumps(output_json, indent=2))
        print("---")

        return output_json

    except Exception as e:
        print(f"An error occurred while generating the security brief: {e}")
        print("Please ensure the `google-genai` library is installed and your GEMINI_API_KEY environment variable is set.")

# --- 5. Execution ---

# ... keep everything above this as-is (SYSTEM_ROLE*, SCHEMAS, generate_risk_profile, etc.)

class TrustBriefInput(BaseModel):
    app_name: str
    vendor_name: str | None = None
    url: str | None = None
    additional_info: str | None = None

def combine_risk_and_brief(risk_profile: dict, security_brief: dict) -> dict:
    """
    Combines risk profile and security brief JSONs into a unified report structure.
    """
    # Calculate normalized_residual_risk
    likelihood = risk_profile.get("likelihood", 1)
    impact = risk_profile.get("impact", 1)
    control_effectiveness = risk_profile.get("control_effectiveness", 0.0)
    inherent_risk = likelihood * impact
    residual_risk = inherent_risk * (1 - control_effectiveness)
    normalized_residual_risk = int(residual_risk * 4)

    report = {
        "id": str(uuid.uuid4()),
        "appName": risk_profile.get("app_name", "Unknown"),
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "url": risk_profile.get("url", "N/A"),
        "content": {
            "resolved_entity": security_brief.get("resolved_entity", {}),
            "risk_level": risk_profile.get("risk_level", "Unknown"),
            "normalized_residual_risk": normalized_residual_risk,
            "likelihood": likelihood,
            "impact": impact,
            "control_effectiveness": control_effectiveness,
            "rationale": risk_profile.get("rationale", {}),
            "classification": security_brief.get("classification", {}),
            "security_posture_summary": security_brief.get("security_posture_summary", {}),
            "safer_alternatives": security_brief.get("safer_alternatives", []),
            "citations": security_brief.get("citations", [])
        }
    }
    return report

# Example usage:
# risk_json = {...}  # Output from generate_risk_profile
# brief_json = {...} # Output from generate_security_brief
# report = combine_risk_and_brief(risk_json, brief_json)
# print(json.dumps(report, indent=2))
def gen_report(input: dict):
    # Ensure you have installed the SDK: pip install google-genai
    # And set your API key: export GEMINI_API_KEY="YOUR_API_KEY"
    load_dotenv()
    key = "GEMINI_API_KEY"
    api_key = os.getenv(key)
    print("Using API Key:", api_key)
    risk_profile = generate_risk_profile(input, api_key)
    security_brief = generate_security_brief(input, api_key)
    report = combine_risk_and_brief(risk_profile, security_brief)
    print(json.dumps(report, indent=2))
    return report

@app.post("/generate_trust_brief")
async def generate_trust_brief_endpoint(input: TrustBriefInput):
    # FastAPI will parse & validate the JSON body into TrustBriefInput
    input_dict = input.model_dump()
    print("Received input:", input_dict)
    result = gen_report(input_dict)
    # Save to file
    save_dir = "reports"
    os.makedirs(save_dir, exist_ok=True)
    file_path = os.path.join(save_dir, f"{result['id']}.json")
    with open(file_path, "w") as f:
        json.dump(result, f, indent=2)
    return result

REPORTS_DIR = Path(__file__).resolve().parent / "reports"  # adjust if needed

@app.get("/saved_reports")
def get_saved_reports():
    if not REPORTS_DIR.exists():
        raise HTTPException(status_code=404, detail="Reports directory not found")

    reports = []
    for file in REPORTS_DIR.glob("*.json"):  # change pattern if they’re .txt or something else
        with open(file, "r", encoding="utf-8") as f:
            data = json.load(f)

        # Normalize to something your frontend `Report` type understands
        reports.append({
            "id": data.get("id") or file.stem,
            "appName": data.get("appName") or data.get("app_name") or file.stem,
            "vendorName": data.get("vendorName") or data.get("vendor_name"),
            "url": data.get("url"),
            "additionalInfo": data.get("additionalInfo") or data.get("additional_info"),
            "timestamp": data.get("timestamp") or datetime.now().isoformat(),
            "content": data.get("content") or data,  # fallback: whole JSON as content
        })

    return reports


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)