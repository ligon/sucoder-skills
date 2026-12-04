---
name: operator-display
description: >-
  Use this skill when you have produced something the human should look at in
  a browser or another GUI (an HTML report, a plot, a rendered page, a local
  web app) and you are working on a host with no desktop of its own. It covers
  opening the window on the operator's screen with `agent-gui` where the host
  provides it, telling the operator when no screen is attached, checking pages
  headlessly for yourself, the fallbacks where no display exists, and the rule
  never to touch a display that belongs to another account.
license: Apache-2.0
---

# Operator Display

Some hosts give the agent account its own remote display, which the operator
attaches to from a laptop. On those hosts you can put a window in front of the
human directly, so do not make them copy a command. The window runs on the
host, as your account, with your files and your network. Only its pixels go to
the laptop.

## When to Use

- You generated HTML, a plot, a preview or a small interactive tool, and the
  next step is for the human to look at it.
- The operator asks you to "show", "open" or "bring up" something.
- You want to check a page yourself. In that case skip the display entirely
  and use a headless browser (see below).

## First: is a display provided?

```sh
command -v agent-gui && agent-gui --help
```

If `agent-gui` exists, use it. If it does not, go to *Fallbacks*. Do not set
`DISPLAY` by hand, and do not start your own X or Xpra server to improvise one.

## Actions

1. **Put the output where your account can serve it.** Use a file in the
   project (not a private temporary directory that you will delete), and pass
   its absolute path:

   ```sh
   agent-gui google-chrome "file://$(realpath report.html)"
   ```

2. **If the page needs HTTP**, for example because it fetches data files or
   uses modules, serve its directory on loopback in the background, then open
   that address:

   ```sh
   python3 -m http.server 8000 --bind 127.0.0.1 &
   agent-gui google-chrome http://127.0.0.1:8000/report.html
   ```

   `127.0.0.1` here is the host where the browser runs, not the laptop. Stop
   the server when you are done with it.

3. **Read what `agent-gui` says, and pass it on.** It returns at once and
   reports whether the operator's screen is attached. If it reports that no
   laptop is attached, tell the operator: the window is waiting, and they will
   see it when they attach (on vantage: `vantage-agent-gui` on the laptop). Do
   not keep relaunching. Each call opens another window or tab.

4. **After regenerating the output**, tell the operator to refresh the page
   rather than opening a new window, unless they asked for one.

## Rules

- **Never touch another account's display.** Do not attach to it, start
  programs on it, read its cookie or socket, or send it input. That includes
  the operator's own session (on vantage, `vgui` and display `:100`). Doing any
  of those amounts to running code as that account.
- **Open only what the operator asked for, or your own work product.** Do not
  open windows to get attention. Never draw anything that imitates a system
  dialog, and never ask for credentials in a window.
- **The clipboard goes to the operator's laptop.** Never put a secret on it.
  You cannot read the laptop's clipboard, and should not try.
- **The browser runs with your account's profile.** Do not sign in to accounts
  in it, and do not use it to act on sites as the operator.
- **Your own checks stay off the operator's screen.** To screenshot or test a
  page, use a headless browser:

  ```sh
  google-chrome --headless=new --screenshot=/path/out.png --window-size=1280,900 "file://$(realpath report.html)"
  ```

## Fallbacks (no `agent-gui`)

In this order:

- **An Artifact or another page-publishing tool** your harness provides, if the
  content may leave the host.
- **A ready-to-run command** for the operator, with the absolute path. Say what
  it will show.
- **A file path the operator can copy** (`scp host:/abs/path .`).

## Pitfalls

- A `file://` page cannot fetch sibling files in most browsers. If the page
  loads data, serve it over HTTP (step 2).
- `agent-gui` returning success means the program started, not that a human
  saw it. Rely on its attached or not-attached report.
- A port already in use: pick another one, or check `ss -ltn` first. Never bind
  a port on anything but loopback for this.

## Host notes: vantage

- The agent display is `:101`, run by `coder` as the user service
  `agent-xpra.service`. `agent-gui` starts the service if it is down.
- The operator attaches with `vantage-agent-gui` on the laptop. Agent windows
  arrive with an orange border and an `[agent]` title.
- The clipboard flows only from the agent to the laptop. The agent cannot open
  URLs or files on the laptop, and has no file transfer or audio.
- Setup, design and rollback are in the runbook:
  `/home/coder/projects/SuCoder_agent/handoffs/evidence/xpra-agent/runbook.org`.

## Changelog

- **<2026-12-04 Fri>**: Initial version, written for the vantage agent display
  (`agent-gui`, Xpra `:101`).
