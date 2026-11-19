"""Publish project-management Markdown files to the Sleep Guardian Confluence space."""

import argparse
import html
import json
import os
from pathlib import Path
from urllib.parse import quote
from uuid import uuid4

import markdown
import requests
from dotenv import load_dotenv


SPACE_KEY = "SG"
CLOUD_ID = "0e5cf026-1f79-412a-8238-2c87a86847fc"
JIRA_DATASOURCE_ID = "d8b75300-dfda-4519-b6cd-e49abbd50401"
EVIDENCE_FILES = (
    "multilingual_support_marathi.png",
    "mobile_app_dashboard.png",
    "mobile_app_settings.png",
    "mobile_app_Assign_caretaker.png",
    "customer_connect_koham.png",
    "customer_connect_snehabandh_Care_Center_visit1.png",
    "customer_connect_snehabamdh_care_center_2.png",
    "cusomer_feedback.png",
)
PAGE_SOURCES = [
    ("Sleep Guardian Home", "CONFLUENCE_HOME.md", None),
    ("To Do (LAB ESE)", "LAB_ESE_NOTES.md", None),
    ("Architecture & Design", "CONFLUENCE_ARCHITECTURE.md", "Sleep Guardian Home"),
    ("Setup & Deployment Guide", "../docs/SETUP_GUIDE.md", "Sleep Guardian Home"),
    ("Test Plan & Test Cases", "CONFLUENCE_TEST_PLAN.md", "Sleep Guardian Home"),
    ("Test Sets & Execution Tracker", "TEST_SETS.md", "Sleep Guardian Home"),
    ("Project Status & Remaining Work", "PROJECT_STATUS.md", "Sleep Guardian Home"),
    ("Known Issues & Bug Log", "BUGS_LOG.md", "Sleep Guardian Home"),
    ("Customer Connect & Stakeholder Validation", "CUSTOMER_CONNECT.md", "Sleep Guardian Home"),
    ("Project Links & Future Scope", "../docs/PROJECT_LINKS_AND_FUTURE_SCOPE.md", "Sleep Guardian Home"),
    ("Implementation Audit - 19 November 2026", "IMPLEMENTATION_AUDIT_2026_11_19.md", "Sleep Guardian Home"),
    ("Cloud Architecture & Readiness", "../docs/CLOUD_ARCHITECTURE.md", "Sleep Guardian Home"),
    ("B.Tech Report - Delivery Completion Baseline", "REPORT_DELIVERY_BASELINE_2026_11_19.md", "Sleep Guardian Home"),
]
JIRA_QUERIES = {
    "TO_DO": 'project = SG AND status = "To Do" ORDER BY priority DESC, updated DESC',
    "IN_PROGRESS": 'project = SG AND status = "In Progress" ORDER BY priority DESC, updated DESC',
    "IN_REVIEW": 'project = SG AND status = "In Review" ORDER BY priority DESC, updated DESC',
    "DONE": 'project = SG AND status = Done ORDER BY updated DESC',
    "OPEN_BUGS": 'project = SG AND issuetype = Bug AND statusCategory != Done ORDER BY priority DESC, updated DESC',
    "TEST_SETS": 'project = SG AND labels = "test-set" ORDER BY created ASC',
}


def load_pages(api_url: str, auth: tuple[str, str]) -> dict[str, dict]:
    pages: dict[str, dict] = {}
    start = 0
    while True:
        response = requests.get(
            f"{api_url}/content",
            auth=auth,
            params={"spaceKey": SPACE_KEY, "type": "page", "limit": 100, "start": start, "expand": "body.storage,version"},
            timeout=30,
        )
        response.raise_for_status()
        results = response.json().get("results", [])
        for page in results:
            pages[page["title"]] = page
        if len(results) < 100:
            return pages
        start += len(results)


def render_markdown(source_path: Path, pages: dict[str, dict]) -> str:
    body = markdown.markdown(
        source_path.read_text(encoding="utf-8"),
        extensions=["tables", "fenced_code", "sane_lists"],
    )
    link_targets = {
        "CONFLUENCE_HOME.md": "Sleep Guardian Home",
        "LAB_ESE_NOTES.md": "To Do (LAB ESE)",
        "CONFLUENCE_ARCHITECTURE.md": "Architecture & Design",
        "SETUP_GUIDE.md": "Setup & Deployment Guide",
        "CONFLUENCE_TEST_PLAN.md": "Test Plan & Test Cases",
        "TEST_SETS.md": "Test Sets & Execution Tracker",
        "PROJECT_STATUS.md": "Project Status & Remaining Work",
        "BUGS_LOG.md": "Known Issues & Bug Log",
        "CUSTOMER_CONNECT.md": "Customer Connect & Stakeholder Validation",
        "PROJECT_LINKS_AND_FUTURE_SCOPE.md": "Project Links & Future Scope",
        "IMPLEMENTATION_AUDIT_2026_11_19.md": "Implementation Audit - 19 November 2026",
        "CLOUD_ARCHITECTURE.md": "Cloud Architecture & Readiness",
        "REPORT_DELIVERY_BASELINE_2026_11_19.md": "B.Tech Report - Delivery Completion Baseline",
        "../project-management/REPORT_DELIVERY_BASELINE_2026_11_19.md": "B.Tech Report - Delivery Completion Baseline",
    }
    for filename, title in link_targets.items():
        page = pages.get(title)
        if page:
            target = f"https://{os.environ['ATLASSIAN_DOMAIN']}.atlassian.net/wiki/spaces/{SPACE_KEY}/pages/{page['id']}"
            body = body.replace(f'href="{filename}"', f'href="{target}"')
    for marker, jql in JIRA_QUERIES.items():
        datasource = {
            "id": JIRA_DATASOURCE_ID,
            "parameters": {"cloudId": CLOUD_ID, "jql": jql},
            "views": [
                {
                    "type": "table",
                    "properties": {
                        "columns": [
                            {"key": "issuetype"},
                            {"key": "key"},
                            {"key": "summary"},
                            {"key": "assignee"},
                            {"key": "priority"},
                            {"key": "status"},
                            {"key": "updated"},
                        ]
                    },
                }
            ],
        }
        encoded_jql = quote(jql, safe="")
        url = f"https://{os.environ['ATLASSIAN_DOMAIN']}.atlassian.net/issues/?jql={encoded_jql}"
        work_item = (
            f'<a href="{html.escape(url, quote=True)}" local-id="{uuid4().hex[:12]}" '
            f'data-card-appearance="block" '
            f'data-datasource="{html.escape(json.dumps(datasource, separators=(",", ":")), quote=True)}">'
            f'{html.escape(url)}</a>'
        )
        body = body.replace(f'<!-- JIRA_QUERY:{marker} -->', work_item)
    for filename in EVIDENCE_FILES:
        safe_filename = html.escape(filename, quote=True)
        image = (
            f'<p>{html.escape(filename)}</p>'
            f'<ac:image ac:width="720"><ri:attachment ri:filename="{safe_filename}" /></ac:image>'
        )
        body = body.replace(f'<!-- EVIDENCE_IMAGE:{filename} -->', image)
    return body


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--only", nargs="+", choices=[title for title, _, _ in PAGE_SOURCES],
        help="Publish only these page titles; other remote pages are left unchanged.",
    )
    parser.add_argument(
        "--prepend-from",
        help="Prepend this Markdown notice from project-management to selected existing pages, preserving their bodies.",
    )
    args = parser.parse_args()
    if args.prepend_from and not args.only:
        parser.error("--prepend-from requires an explicit --only page list")
    selected_sources = [source for source in PAGE_SOURCES if not args.only or source[0] in args.only]
    workspace_root = Path(__file__).resolve().parents[2]
    docs_dir = Path(__file__).resolve().parent
    load_dotenv(workspace_root / ".claude" / ".env")

    domain = os.environ.get("ATLASSIAN_DOMAIN")
    email = os.environ.get("ATLASSIAN_EMAIL")
    token = os.environ.get("ATLASSIAN_API_TOKEN")
    if not all((domain, email, token)):
        raise SystemExit("Missing Atlassian credentials in the existing local .claude/.env file.")

    api_url = f"https://{domain}.atlassian.net/wiki/rest/api"
    auth = (email, token)
    pages = load_pages(api_url, auth)

    if args.prepend_from:
        missing_pages = [title for title, _, _ in selected_sources if title not in pages]
        if missing_pages:
            raise SystemExit(f"Cannot prepend to missing pages: {missing_pages}")
        notice_path = docs_dir / args.prepend_from
        notice = render_markdown(notice_path, pages)
        marker = f"<!-- PUBLISHER_NOTICE:{notice_path.stem} -->"
        for title, _, _ in selected_sources:
            page = pages[title]
            original = page["body"]["storage"]["value"]
            if marker in original:
                print(f"Notice already present: {title}")
                continue
            payload = {
                "id": page["id"], "type": "page", "title": title,
                "version": {"number": page["version"]["number"] + 1},
                "body": {"storage": {"value": marker + notice + "<hr />" + original, "representation": "storage"}},
            }
            response = requests.put(f"{api_url}/content/{page['id']}", auth=auth, json=payload, timeout=30)
            response.raise_for_status()
            print(f"Prepended notice; preserved body: {title} ({page['id']})")
        return

    unavailable = [source for source in selected_sources if not (docs_dir / source[1]).is_file()]
    if args.only and unavailable:
        raise SystemExit(f"Selected source files are unavailable: {[source[1] for source in unavailable]}")
    for title, filename, _ in unavailable:
        print(f"Preserving remote page; local source unavailable: {title} ({filename})")
    selected_sources = [source for source in selected_sources if source not in unavailable]

    for title, filename, parent_title in selected_sources:
        if title in pages:
            continue
        source_path = docs_dir / filename
        body = render_markdown(source_path, pages)
        payload = {
            "type": "page",
            "title": title,
            "space": {"key": SPACE_KEY},
            "body": {"storage": {"value": body, "representation": "storage"}},
        }
        if parent_title and parent_title in pages:
            payload["ancestors"] = [{"id": pages[parent_title]["id"]}]
        response = requests.post(f"{api_url}/content", auth=auth, json=payload, timeout=30)
        response.raise_for_status()
        page = response.json()
        pages[title] = {"id": page["id"], "title": title, "version": {"number": 1}}
        print(f"Created: {title}")

    pages = load_pages(api_url, auth)
    for title, filename, _ in selected_sources:
        page = pages[title]
        body = render_markdown(docs_dir / filename, pages)
        payload = {
            "id": page["id"],
            "type": "page",
            "title": title,
            "space": {"key": SPACE_KEY},
            "version": {"number": page["version"]["number"] + 1},
            "body": {"storage": {"value": body, "representation": "storage"}},
        }
        response = requests.put(f"{api_url}/content/{page['id']}", auth=auth, json=payload, timeout=30)
        response.raise_for_status()
        print(f"Published: {title} ({page['id']})")


if __name__ == "__main__":
    main()