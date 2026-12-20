#!/usr/bin/env python3
"""Build Kyuri Park's portfolio into dist/.

    python3 build.py           build once
    python3 build.py serve     build, serve at http://localhost:8000, rebuild on refresh
    python3 build.py images    make a smaller copy of each large image, for phones (macOS)
    python3 build.py lock nbcuniversal   seal a locked project with a password (LOCK_FOLDER)

Content lives in content/*.json and page structure in templates/*.html.
Standard library only (Python 3.8+), so there is nothing to install.
"""

import argparse
import base64
import getpass
import hashlib
import hmac
import html
import io
import json
import math
import os
import re
import shutil
import socket
import struct
import subprocess
import sys
import threading
import time
import unicodedata
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import quote, unquote, urlsplit

ROOT = os.path.dirname(os.path.abspath(__file__))
CONTENT_DIR = os.path.join(ROOT, "content")
TEMPLATE_DIR = os.path.join(ROOT, "templates")
ASSET_DIR = os.path.join(ROOT, "assets")
DIST_DIR = os.path.join(ROOT, "dist")

# Size of the gray placeholder for each kind of slot, used until a real file exists.
PLACEHOLDER_SIZES = {
    "cover": (1440, 2000),     # 18:25, Work's tiles (--tile-ratio in style.css; README's size
                               # since 2026-11-13, here since 2026-11-14; 4:3, --thumb-ratio,
                               # before, which Home's cards keep, cropping it)
    "wide": (2400, 1350),      # 16:9, hero and full-width images and videos
    "pair": (1200, 1500),      # 4:5, each image in a two-image row
    "piece": (1440, 2000),     # 18:25, the images of an item with no page of its own, as a
                               # cover (4:3 until 2026-11-14)
    "archive": (1200, 1500),   # 4:5, an Archive image whose size can't be read
    "opening": (3016, 1696),   # 16:9, the opening's prints (the city, the Bean)
}
# The gray boxes that stand in for Archive images in the lightbox until the files exist, in
# turn: 4:5, 1:1, 3:2, 3:4, 16:9, 2:3, 5:4, 3:5. Real images keep their own shape there. (On the
# page every tile is one shape since 2026-11-13, --tile-ratio in style.css.)
ARCHIVE_BOXES = ((1200, 1500), (1500, 1500), (1500, 1000), (1200, 1600),
                 (1600, 900), (1000, 1500), (1500, 1200), (900, 1500))
PIECE_FOLDER = "assets/images/pieces"
# The logo, one mark, in the header, the footer and behind About's Q&A (read_mark). Since
# 2026-12-12 night the magpie in dots (the user's ask, of a preview that night: "로고 이렇게"):
# the bird of the waiting screen (tools/magpie-flight/flap.py) side on, its wings up, its tail a
# long row of single dots, on a grid of round dots: assets/logo/magpie-dots.svg, set down by
# tools/logo/dots.py, beating its wings while hovered (data-flap, main.js); the header its own
# cut, fewer dots and larger (LOGO_MARK_SMALL). From 2026-12-11 evening to then the magpie in
# crescents (the user's pick, of three drawn that day, the fewest parts: the magpie of
# Kkachiul, their hometown, a village of magpies; asked for a symbol in place of letters):
# assets/logo/magpie.svg, drawn by tools/logo/magpie.py, the header's pecking when hovered
# (data-peck). Before, the same afternoon, "Kr" in Amibes Display, the font they made
# with TypeLab (assets/logo/kr.svg, tools/logo/kr.py; hovered, in the header, its r wound out
# into "Krrrr"; the user found it weak as design); style.css keeps its hover for it. None: the
# two suns, the logo from 2026-11-13 (HEADER_LOGO in the header, FOOTER_LOGO in the footer with
# its key, FOOTER_KEY, and behind the Q&A).
LOGO_MARK = "assets/logo/magpie-dots.svg"
# The header's cut of the mark, when it has one (None, or the file missing: LOGO_MARK there too).
LOGO_MARK_SMALL = "assets/logo/magpie-dots-small.svg"
# The two suns, the logo from 2026-11-13 to 2026-12-11 (LOGO_MARK), each sun a sunburst, side by
# side, their rays crossing between them: the small cut for the header, the big one, with more
# rays, for the footer. The identity sheet and the Q&A poster (both off) still draw them.
HEADER_LOGO = "assets/logo/logo-small.svg"  # the header's (header_logo)
FOOTER_LOGO = "assets/logo/logo.svg"  # the footer's, large, with more lines (footer_logo)
# In the logo's place at the footer's right since 2026-12-13 (the user's pick, of drafts: the
# footer as it was, with About's magpie flying at its persimmon, "이 이미지를 활용한 건 귀여워",
# then "2"): the two in dots, as About draws them, one picture (tools/logo/pair.py), set as an
# image (style.css's .footer-logo.is-pair). None: the logo (LOGO_MARK), large, as before.
# Since the same evening the magpie alone ("감 없이 까치만 넣어줘"; pair.py --magpie);
# assets/logo/magpie-persimmon.svg, the two, is kept.
# Since 2026-12-15 the persimmon alone, turning on its stem while the pointer is on the footer
# (the user's ask: "까치가 계속 화면에 반복적으로 나오니 푸터에 있는 까치를 감으로 바꾸면 어떻게
# 보일지 보여줘. 커서를 올리면 회전하는 에니메이션"; tools/logo/kam.py), the magpie being in the
# header, the cursor and every page's opening already. "assets/logo/magpie-footer.svg": the
# magpie again, flying in place.
FOOTER_PAIR = "assets/logo/persimmon-footer.svg"
# The footer's links since 2026-12-13 (the user's pick, of drafts after "어떤 부분이 어떤 것인지
# 구분이 잘 안가고 중요한 부분인지 잘 모르겠어": "c. 그리고 글자 contact는 빼줘"): the email,
# large, in the display face, the way to reach the user, with LinkedIn, GitHub and the résumé in
# a line under it; the header's Work, Archive and About no longer repeated there. False: the two
# columns, the header's links and the contact links, as before.
FOOTER_MAIL = True
ARCHIVE_FOLDER = "assets/images/archive"
ARCHIVE_COLUMNS = (2, 3, 3)  # Archive's columns on phones, from 768px, from 1200px (as in style.css)
# How wide an Archive image shows in its column, so the browser can take the smaller copy
# (001-small.jpg next to 001.jpg) when there is one. Edge to edge since 2026-11-13, so a third
# of the window from 768px, half on phones.
ARCHIVE_SIZES = "(min-width: 768px) 33vw, 50vw"
AXIS_LETTERS = "ABCDEFGH"  # a grid's columns, as an architect's axes are lettered
# The same for the other images (since 2026-11-09; only Archive's before), as style.css lays
# them out: the track's middle card (on Home, and Work's slider: from 768px, 62% of the
# window's height and up across, half of it down from 1200px, at 4:3, so about 67vh to 85vh
# wide, the larger taken; the page's width on phones), Work's tiles (1, 2, then 3 columns),
# images edge to edge or the page's width, and the two in a two-image row. Work's tiles run edge
# to edge since 2026-11-13: a third of the window from 768px, half on phones.
HOME_SIZES = "(min-width: 768px) 85vh, 100vw"
WORK_SIZES = "(min-width: 768px) 33vw, 50vw"
LEAD_SIZES = "(min-width: 768px) 67vw, 100vw"  # Work's tile two columns wide (WORK_LEAD)
WIDE_SIZES = "100vw"
PAIR_SIZES = "(min-width: 768px) 50vw, 100vw"
# A "row" block's image across two of Work's three columns from 768px (two images: a column
# each), and a "grid" block's images, two across (since 2026-11-26).
ROW_SIZES = "(min-width: 768px) 67vw, 100vw"
ROW_PAIR_SIZES = "(min-width: 768px) 33vw, 100vw"
COVER_ROW_SIZES = "(min-width: 768px) 75vw, 100vw"  # a row's image on a page opening on its work
INSET_SIZES = "(min-width: 768px) 67vw, 100vw"      # an image set in from the edges ("size": "inset")
GRID_SIZES = PAIR_SIZES
GRID3_SIZES = "(min-width: 768px) 33vw, 100vw"   # a grid three across ("columns": 3)
# A deck's pages in a "chapters" block: three across from 768px, one under another on phones
# (since 2026-12-14; two and a half across in a strip, moved by these arrows, from 2026-11-30).
CHAPTER_SIZES = "(min-width: 768px) 33vw, 100vw"
# Since 2026-12-14 the site's arrow (style.css's --icon-arrow-right, Previous / Next's) at 12px,
# its line 1.2px (the user's ask: "화살표가 여기저기 많이 쓰이는데 화살표의 형태가 통일이 되지 않은
# 부분들이 있어. 고쳐줘"; a shorter head on a 16px square before).
ARROW_BACK = ('<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" '
              'focusable="false"><path d="M11.5 6H1M5.25 1.75 1 6l4.25 4.25"/></svg>')
ARROW_ON = ('<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" '
            'focusable="false"><path d="M.5 6H11M6.75 1.75 11 6l-4.25 4.25"/></svg>')
SMALL_SUFFIX = "-small"
# `python3 build.py images` makes the smaller copies: 1200px wide (enough for a phone at 3x and
# half a laptop's screen at 2x), or for Archive 800px on the long side, as its README part says;
# only for an image at least SMALL_WORTH times that, or the copy saves too little.
SMALL_WIDTH = 1200
ARCHIVE_SMALL_SIDE = 800
SMALL_WORTH = 1.25
SMALL_SOURCE_EXTS = (".jpg", ".jpeg", ".png", ".webp", ".avif")
COVER_VIDEO_EXTS = (".mp4", ".webm")
OG_IMAGE_EXTS = (".jpg", ".jpeg", ".png")
MAX_ONE_LINER_WORDS = 3
MIN_FEATURED, MAX_FEATURED = 3, 5  # how many projects Home should show
CATEGORIES = ("digital", "brand", "physical")  # Work's filters, in toggle order after All
# Whether Work shows its filters. Off since 2026-11-09: with a short list, All / Digital / Brand /
# Physical read as three careers, not one product designer's work. True brings them back as they
# were ("category" still sorts every item, so nothing else needs to change).
WORK_FILTERS = False
# What the site opens on. False (since 2026-11-12, the user's ask: the projects first, plainly,
# with Home's wheel hard to bring to a finish): Work's grid at /, with the opening over it
# (OPENING; none from 2026-12-12 to 12-13, intro.js's before), and /work/ sends visitors on to /. True (2026-11-10 to 11-12, laid out from the
# user's own sketch): Home, at /: the intro sentence, the featured projects on a wheel
# (track.js), and the middle one's name; the grid at /work/. Home's code and styles stay, so
# True brings it back as it was.
HOME_TRACK = False
# Home's opening (since 2026-12-13, the user's scene drawn as a film in tools/opening/, then
# "위아래 검은 띠 잘리는 건 없애줘. 그리고 웹사이트에 적용해서"): the film over the whole window the
# first time Home opens in a tab, the magpie spinning into a persimmon that bursts, its light
# burning the window out to white, the page developing out of the white (opening,
# assets/js/opening.js, style.css's "Home's opening"). OPENING_FILM is cine.py --web's cut.
# False: / opens straight on the page.
OPENING = True
OPENING_FILM = "assets/images/opening/opening.mp4"
# The opening's subtitles' times (since 2026-12-14, the user's ask: "오프닝 페이지의 자막을 about
# 페이지의 자막과 사이즈를 맞춰줘"): the film has no words in it; the page sets them over it as
# About's are (style.css's .film-line, opening.js times them), written by cine.py --web.
OPENING_CUES = "assets/images/opening/opening.json"
# Whether Work offers a second view of the same items (since 2026-11-10): two icons, grid and
# slider, at the right of the line over the grid, where the filters were (work_views). The
# slider is Home's track (track.js) with every item on Work, one at a time. The grid shows
# first; the browser remembers a visitor's pick (localStorage, main.js). False: the grid alone.
# Off since Home came back (HOME_TRACK), later the same day: Home's wheel is that slider now.
WORK_VIEWS = False
# Whether Work offers a ring (since 2026-11-12, the user's ask, after sarahsarazen.com/#projects):
# RING and GRID, as words at the right of the line over the grid (ring_views), and with RING the
# same items as objects on an oval ring that turns slowly (ring.js): each item's own object image
# ("object" in content/projects.json, a cutout on a clear background) or, until it has one, a
# shape (templates/ring.html). From 768px: on a phone the ring would be too small, so phones get
# the grid. The browser remembers a visitor's pick, as with WORK_VIEWS. False: the grid alone.
# Not together with WORK_VIEWS (one second view at a time).
# Off since 2026-11-13 (the user's ask: Work laid out as gougoucore.com's Work, a sentence over
# the grid and the grid edge to edge, with no switch). True brings the ring and its switch back,
# the switch on its line under the sentence.
WORK_RING = False
# Which shows to a visitor who hasn't picked: the ring (True, since 2026-11-12, the user's ask, the
# same evening), or the grid (False). Phones, and browsers without JavaScript, get the grid.
RING_FIRST = True
# The ring's places at the least: with fewer items they go around more than once (8 items: twice),
# each coming again on the far side, as on sarahsarazen.com's.
RING_MIN_SLOTS = 16
RING_SHAPES = 8  # the stand-in shapes in templates/ring.html, #ring-shape-1 to -8
# Drawing sheets (a mock since 2026-11-22, the user's ask: a visual identity from their own story,
# the architect they wanted to be as a kid, in About's Q&A): a project's page drawn as an
# architect's drawing sheet. Its facts become a title block, cells in 1px lines in Work's columns:
# Role, Team, and its timeline as a line of events ("milestones": a year and a note each; see
# sheet_meta for the Scale cell and the logo's stamp, there until 2026-11-26). Each section's
# heading is a detail callout: a circle split by a line, the section's number over the sheet's.
# Previous / Next show the sheets' numbers. On Light Life alone first (the mock), on every project
# page since the same day (the user liked it). True: every project page; or a tuple of slugs, like
# ("light-life",); False or (): none, the facts as a row as before.
SHEET_PROJECTS = True
# A project's section headings as detail callouts, the section's number over the sheet's, a
# circle split by a line, the heading in 12px mono capitals on the line running on from it
# (2026-11-22 to 2026-11-26). Off since 2026-11-26 (the user's ask: the page's body didn't read,
# nothing told a visitor at a glance what a section was about): each section opens on a line
# across the window, its heading in the title style, its number (01) before it in the label
# style (text_block). True brings the callouts back.
SECTION_CALLOUTS = False
# A project's page opens on its work (since 2026-12-10, the user's ask: "Work의 각 개별 프로젝트
# 페이지들의 공통 구조가 단조롭고 ai 로 만든 느낌이야. 첫 페이지에 강렬한 메인 비주얼을 보여주고,
# 텍스트를 최소화한, 깔끔하고 디자인적으로 감각적인 페이지 구성/디자인을 다시 해줘"). The first
# screen is its main visual ("hero") edge to edge, as tall as the window leaves under the header
# and over one bar: the title large at the left, its type and timeline small at the right. Then
# its statement large on the paper, a few words ("intro"), its facts in a row; then the work,
# images first, each the size and side its block asks ("size", "side", "band"), with a line or
# two beside it, in place of numbered sections, each opening on a rule with its heading large.
# (project_cover, cover_hero; style.css's Project page, opening on its work.) False: the page
# as it was from 2026-11-14 to 2026-12-10, the title, statement and title block over the hero,
# numbered sections under it (SHEET_PROJECTS, SECTION_CALLOUTS).
PROJECT_COVER = True
# The footer's logo with its key (since 2026-11-22, the user's ask: the logo's story, as on a
# drawing sheet's stamp), from 768px; on phones the logo alone (the words wouldn't fit beside
# each other at its size). False: the logo alone everywhere. It calls out the two suns, so only
# while they are the logo (LOGO_MARK None).
FOOTER_KEY = True
# Work's and Archive's grids with an architect's axis bubbles over them (axes; Work's since
# 2026-11-22, the user's ask, with the drawing sheets; Archive's the same day, the drawing system
# taken across the site): a circle over the middle of each column, A, B (and C from 768px), a
# center line down from it to the grid's top line. False: none (since 2026-11-25, the user's
# ask: on Work they named nothing, the columns mean nothing, and the user couldn't read them).
GRID_AXES = False
# Work's tile two columns wide (since 2026-11-26, the user's pick, to close the last row: with 5
# items it was a hole; a tile leading on to the Archive was tried there the same morning, the bare
# paper with words, then nine of its images, and dropped, unfinished, then dated): the item marked
# "wide": true in content/projects.json. Editorial Collection, the last, since later that day (the
# user's ask: the big box for the item that holds many works, its title saying so), so from 768px
# NBCUniversal and it are the second row, and on phones it's the last row to itself. Before that,
# the same day, Light Life: first, then second after TypeLab (on phones the row under TypeLab and
# Clack, numbered in that order). It can stand anywhere: the grid fills a hole the wide tile
# leaves with a later tile (dense), work_layout finds where each tile stands at 3 across and at 2,
# and from that its number as seen (counting down the page at both widths) and the lines. Its
# image is a project's "coverWide" if given, else its cover, cropped wider; an item with no page
# shows its first two images side by side (WIDE_PAIR). False: every tile one column. Since
# 2026-11-28 no item is marked wide (the user's ask: "Editorial collection 이 지금은 두칸을
# 차지하고 있는데, 한칸으로 줄여줘. 그리고 Universal과 위치를 바꿔줘"): Editorial Collection one
# cell, fourth, and NBCUniversal fifth, the last row closed with an empty cell; kept on, so a
# tile marked "wide" again spans two.
WORK_LEAD = True
# The wide tile of an item with no page (WORK_LEAD): its first two images side by side, each the
# shape of one tile, so it looks like more than one work (since 2026-11-26, Editorial Collection's
# two posters, the user's ask that it feel like a place holding many works). False: its first
# image alone, cropped wider.
WIDE_PAIR = True
# One rule for Work's tile images (since 2026-11-26, the user's ask, after asking why the site
# didn't feel as strong, unified, and clean as gougoucore.com, whose tiles are all shot one way;
# "both are good, apply them well" to the two rules offered; README's Thumbnail rule). Each
# tile has two images: its DETAIL (rule B), one part of the work grown to fill the tile, with no
# UI or words but the work's own ("detail" in projects.json: how much it grows and from where),
# and its LIFE (rule A), the work as a real thing in a real place in daylight ("life": an image
# file). "detail": at rest the tile shows the detail, and hovered or focused it pulls back to the
# whole work, the life image where there is one, else its own image whole. "life": the other way
# round, for once every tile has its life image (TypeLab, Clack, and NBCUniversal had none yet).
TILE_REST = "detail"
TILE_POINT_RE = re.compile(r"^\d{1,3}% \d{1,3}%$")  # a "detail"'s "at" or "fit": "50% 40%"
# Archive drawn as a plan (since 2026-11-22, the user's ask: the drawing system and their story
# in one page): content/site.json's "scales" are its columns, named axis bubbles A, B, C, D
# (Object, Page, Screen, Space); each image in archive.json says its "scale" and stands in that
# column, numbered down it, A01, A02... (archive_plan). (Places down the side, Korea,
# Philadelphia, Chicago, Anywhere, for an hour that day: the user found them unneeded.)
# False, or no "scales" in site.json: the plain gallery, every image in the file's order.
ARCHIVE_PLAN = True
# Archive as a binder of tracing-paper sheets, a sheet a scale, punched down its edge, its
# images loose on it, the sheets laid one over another as the page scrolls (since 2026-11-23,
# the user's ask: Archive with more of who they are and a story; archive_binder). Over
# ARCHIVE_PLAN when both are on.
ARCHIVE_BINDER = True
# Archive as one drawing that tells one story (since 2026-11-24, the user's ask, from an
# architecture student's sheet on their Pinterest, "Across the Arid Landscape": a masterplan's
# sequence drawn down one axis, fragments of images collaged along it, numbered stations I to IX
# called out at the side, the photos grouped by brackets, a scale bar and a legend at the foot):
# one axis down the page, the scales in order along it, A Object to D Space, every image a
# station on it, numbered I, II, III in the story's order, its words at the side on a dashed
# leader; each scale's name, field and line at the left in a bracket; the axis solid for what
# the user studied and worked in, dashed for Space, the architect they wanted to be, with where
# their life came near it marked on it and "I never became one." where it ends; under it a scale
# bar of the four scales and the legend (archive_sequence). Over ARCHIVE_BINDER and ARCHIVE_PLAN
# when on. False: the binder.
ARCHIVE_SEQUENCE = True
# How wide a station's image shows: up to about a third of the window from 1200px (the axis's
# side, at Space's width), most of it on phones.
SEQUENCE_SIZES = "(min-width: 1200px) 32vw, (min-width: 768px) 64vw, 90vw"
# Archive as one map (since 2026-11-24, the user's ask: Archive shows their work and who they
# are in images more than words, as one map rather than a list, after an architecture
# student's narrative sheet; that evening closer together, more joined, and in time's order,
# after the masterplan sequence on their moodboard; that night free, their interests across
# fields and their eye, not sorted into A B C D): every image on one sheet, oldest first, big
# and small, left and right as on a pinboard, overlapping a little, and one dashed thread
# through them in that order, pin to pin, each pin with its number, 01, 02 (and its date when
# it has one); no other words (captions are in the lightbox). Drawn twice, from 768px and on
# phones (archive_map, map_layout). (That afternoon the scales fanned over "How people
# actually live"; that evening each scale had a lane at the right, Space's dashed.) Over
# ARCHIVE_SEQUENCE, ARCHIVE_BINDER and ARCHIVE_PLAN when on. False: the sequence.
ARCHIVE_MAP = True
# The map's order (since 2026-11-25, the user's ask: "group the same field and the same project
# together"): by field, in site.json's "scales" order (Object, Page, Screen, Space), and within a
# field each project's images side by side (an image's "project" in archive.json; one without is
# a project of its own), a field's projects oldest first; a wider gap between fields, and still
# no lanes or names on the map (the user turned those down on 2026-11-24). False: time's order.
ARCHIVE_MAP_GROUPS = True
# The map as a board of groups (since 2026-11-25, the user's ask with a moodboard page: "group
# them more clearly and cleanly, like this"): a group a field, each a tight collage under its
# title (the scale's name, its field beside it), in two columns from 768px and one on phones;
# a project's images in a row of their own, circled loosely by a 1px line with the project's
# name and year on it; no thread or numbers. Needs ARCHIVE_MAP_GROUPS. False: the groups'
# map above (bands, a thread through them, numbers).
ARCHIVE_MAP_BOARD = True
# How wide a map's image shows: up to about a third of the window from 768px (the biggest),
# two thirds on phones.
MAP_SIZES = "(min-width: 768px) 34vw, 66vw"
# Archive as one grid with no gaps (since 2026-11-26, the user's asks, after the expressive
# layouts were hard to make both theirs and good-looking: a clean grid, the drawing system in its
# details; then "with no gaps, like gougoucore.com/13/", its Lab): every image, by field and
# project, edge to edge right under the header, Work's columns, solid black 1px lines between
# them (construction lines and + marks for an hour, then, at the user's ask, as gougoucore's),
# nothing under the images (the lightbox has the captions); every cell Work's tiles' height
# (ARCHIVE_ROW_RATIOS), and where the last row wouldn't be full, a landscape image spans two
# columns (archive_grid, flow_rows). Over every layout above when on. (The same morning, for an
# hour, a section a field under its name, a bar with a number and the project under each image.)
# False: the board.
ARCHIVE_GRID = True
# On phones, from 768px (set on the grid as --cols-phone / --cols-desktop for style.css). Work's 3
# again since 2026-12-01, every image one cell, none wide (the user's ask, after an analysis
# against gougoucore.com/13/, whose Lab is 3 across, every cell alike: rows of wide and narrow
# cells, each row laid out its own way, read busy; a cell a quarter of the window, small; "너가
# 보고 판단해서 해줘"); 4 from 2026-11-30 (the user's ask: "한 줄에 3-4 개씩"), Work's 3 before.
ARCHIVE_GRID_COLS = (2, 3)
# Where Archive's last row is one cell short, its last image spans two (placed_rows) when True;
# False since 2026-12-01 (with the 3 columns above): the row closes on an empty cell instead, as
# Work's does, so every cell stays one shape.
ARCHIVE_FILL_LAST_ROW = False
# A Work item's page of many works (build_collection) keeps Work's 3 from 768px.
COLLECTION_GRID_COLS = (2, 3)
# As ARCHIVE_FILL_LAST_ROW, for that page: False since 2026-12-10, when the Mock & Proper reel (4:5)
# came last on the Editorial page (the user's ask: "Editorial 페이지에 ... Mock&Proper.mp4 이
# 영상도 추가해줘") and, spanning two columns on the last row, lost its wordmark to the crop.
COLLECTION_FILL_LAST_ROW = False
# On that page, a wide work that finds one cell left in its row (on phones, two across) starts
# the next row, whole, the row before closing on an empty cell (placed_rows' wrap_wide), rather
# than shrinking to the one cell: True since 2026-12-14, when words came between the rows
# (a work's "after") and the Pattern Book (36:25), after Mock & Proper on phones, shrank to a
# cell its spread didn't fit; it had a row of its own there before.
COLLECTION_WIDE_WRAPS = True
# The shapes a row of Archive's grid can take, a cell's width over its height, each row taking
# the one that crops its images least. One since later on 2026-11-26 (the user's ask: every cell
# one height): Work's tiles' 18:25, so the two pages share one rhythm (18:25 to 5:4 crop about
# as much, a quarter of each image on average). For an hour before, three, tall as Work's, square
# or low (18 / 25, 1, 5 / 4), as gougoucore.com's Lab's rows are tall or low.
ARCHIVE_ROW_RATIOS = (18 / 25,)
WIDE_MIN_PX = 1200  # an image narrower than this is a poor pick to span two columns (blurred)
# Archive's grid in content/archive.json's order (since 2026-11-26, the user's ask: to set the
# order themselves, which they did in Figma, the Archive file's page "Archive — order"), its
# images marked "wide": true there two columns wide, at both widths (placed_rows). False: by
# field and project as on the board (archive_in_groups), the wide ones picked by flow_rows, as
# they are, in either order. Since 2026-11-27 (the user's ask: three images a row, not a wide and
# a single), with an image Figma page to lay out, "Archive — 3 across"; later that day the user
# laid it out: rows of three cells, some images wide again (from 768px; on phones a wide one
# with one cell left in its row takes just that cell, placed_rows), and beside some cells the
# images that take turns in them (CYCLE_SECONDS, "cycle" in archive.json).
ARCHIVE_FILE_ORDER = True
# Images taking turns in one cell of Archive's grid, like a GIF (since 2026-11-27, the user's
# ask, with their Figma page: each cell's other images set beside it, joined by a line, "양 옆
# 이미지들은 gif 처럼 바뀌는 설정"): an image's "cycle" in archive.json lists the ids of the
# others, in turn after it; they get no cell of their own. A hard cut every CYCLE_SECONDS, every
# cell on the same beat (style.css, .archive-frames); still on the first with reduced motion.
# The lightbox opens on the one showing, and its arrows step through every image. Up to
# CYCLE_MAX images a cell (style.css has a rule per count).
CYCLE_SECONDS = 1  # as 014's GIF had (2026-11-26, the user's ask)
CYCLE_MAX = 4
# Off since 2026-11-29 (the user's ask: "archive 페이지에 gif 처럼 여러 이미지가 번갈아 나오는 것을
# 없애줘", then their pick: every image in its own cell): each image in archive.json gets a cell
# of its own, in the file's order, and "cycle" there is still checked but not used. True: the
# images of a "cycle" take turns in their cell again.
ARCHIVE_CYCLE = False
# Archive's images whole on the paper (since 2026-12-13, the user's asks, after an analysis of
# why the page read cramped, "답답해보이는 이유": its frame was gougoucore.com/13/'s, but 9 of
# its 15 images ran into their cells' edges, its landscapes showed half their width, 15
# backdrops side by side with nothing between them). Of the drafts, every image whole in its
# cell on the paper, the rows by tone ("나도 c+b 가 좋다"); of the ways to draw that grid, no
# lines, each row's images standing on one bottom line ("2번 선없는게 깔끔하다"); then each
# row only as tall as its tallest image needs, so a row of landscapes isn't a band of empty
# paper ("이 부분 다 가로형 이미지라 빈공간이 많이 생겨") and the second row shows in the first
# screen ("첫화면 하단에 이미지가 좀 더 보이게"; archive.json's order puts three tall ones there).
# Every image whole (an image's "cell" detail isn't used, the lightbox's file shows), with
# ARCHIVE_MAT_X of its column's width bare at each side and ARCHIVE_MAT_Y above and below, its
# bottom on its row's (mat_rows, style.css .is-mat). False: each image fills its cell, cropped
# (ARCHIVE_ROW_RATIOS), solid lines between.
ARCHIVE_MAT = True
# Of a column's width: the paper at each side of an image (48px at 1440 wide), and above and
# below it (68px: 48 + 20), so 96px between images across a row and 136px between rows, the
# rows 40px further apart than in the first drafts (the user's pick, of +16, +32 and +48 drawn:
# "+ 40으로 해줘").
ARCHIVE_MAT_X = 0.10
ARCHIVE_MAT_Y = 0.10 + 20 / 480
# Archive's stories (archive.json's "story", a line under an image's caption in the lightbox,
# since 2026-12-10) off since 2026-12-14, the user's ask ("아카이브에 이 설명 문장들 없애줘"):
# the caption and date only; a "credit" (how it was made, "Midjourney") after the date on the
# caption's one line, as a link is (since 2026-12-14, the user's ask: shorter, and on one line).
# The lines stay in archive.json; True shows them again.
ARCHIVE_STORIES = False
# About's scales (since 2026-11-22, the user's ask: About carrying the drawing system and their
# story): under the paragraph, site.json's "scales" as a title block, a cell each, A to D, its
# bubble and name, the field it comes from and a line of the user's own account, and a link to
# its column on Archive (about_scales). False: none.
ABOUT_SCALES = True
# About's scales drawn as orbits round what they share, over (beside, from 1200px) their cells
# (since 2026-11-23, the user's moodboard; build.py's orbits). Needs ABOUT_SCALES.
ABOUT_ORBITS = True
# ...drawn in 3D, as a globe that turns (since 2026-11-24, the user's ask, from an orbit diagram
# turning in 3D on their Pinterest), and, the same day, the whole section, the user as a designer
# in one simple picture: the scales as orbits tilted each its own way round what their work is
# about, the cells kept for screen readers (build.py's globe, assets/js/globe.js). False: the
# orbits flat, still, beside the cells. Needs ABOUT_ORBITS.
ABOUT_GLOBE = True
# The globe's key as paragraphs (since 2026-11-25 evening, the user's ask: cleaner, without the
# boxes): each group's heading, then its lines as one paragraph, no words or works beside them
# (globe_key). False: a box ruled in ink lines, a cell a word, its work at its right.
GLOBE_KEY_PROSE = True
# The globe and its key held in the window while the page scrolls on (since 2026-11-26, the
# user's go-ahead: nothing happened as the page scrolled, and the globe was gone before its
# key's last part was read; the key's parts spread out beside a held globe left too much empty
# paper, the user's ask the same day): from 1200px the section a window's height under the
# header, the globe sized to fit, stuck there while the page scrolls a further 120% of the
# window, over which the key's parts light their parts of the drawing in turn, a third each
# (globe.js read(), style.css .is-scrolly). False: side by side, scrolling as one. (Off since
# later that day, the user's ask: About's parts laid over one another instead, ABOUT_SHEETS.)
GLOBE_SCROLL = False
# About's parts as a binder's sheets, as Archive's are (since 2026-11-26, the user's ask: rather
# the sections stacking up as the page scrolls): the paragraph, the globe and the Q&A each
# stays as the page scrolls on, under the header or, if taller than the window, where its foot
# meets the window's foot, and the next is laid over it on tracing paper, the one under showing
# through, soft (main.js sets --sheet-top; style.css .about-sheets). From 1200px the globe's
# sheet is a window tall, the globe as big as fits. False: they scroll by one after another.
ABOUT_SHEETS = True
# About's identity sheet (since 2026-11-25 night, the user's ask, from a moodboard poster: a
# collage on tracing paper, prints under the sheet, construction lines and + marks in ink over
# them, numbered parts in a mono, big type): the site's own identity drawn on one sheet after
# the Q&A, from site.json's "identity": the logo with its construction and key, the website's
# pages as prints the ink traces, the type, the paper and ink, and the drawing's parts
# (about_identity). False: none. (Off since the same night, the user's ask: it read as a design
# system; ABOUT_POSTER in its place.)
ABOUT_IDENTITY = False
# About's Q&A as a poster (since 2026-11-25 night, the user's ask, after the same moodboard
# poster: its visual language, the Q&A for its words, all of it on one screen): after the Q&A,
# a sheet one screen tall, the six questions laid out on tracing paper as that poster's parts
# are, from site.json's "qaPoster" (about_poster, Poster). False: none. (Off since the same
# night, the user's ask: it said again what the Q&A over it says; QA_LOGO in its place.)
ABOUT_POSTER = False
# Behind About's Q&A, the logo, huge, soft and faint, as if under the tracing paper the page is
# (since 2026-11-25 night, the user's ask, in place of the Q&A poster, whose under-the-paper
# logo it keeps; about_qa). False: none.
QA_LOGO = True
# Under About's paragraph, the user's portrait, the opening's photo, filling the first sheet
# edge to edge, a window tall, the words over it (since 2026-11-29, the user's asks: About was
# all one paper, light from top to bottom; a black sheet for the globe, tried the same day,
# turned the drawing into something else; the photo beside the words, then under them, then
# filling the sheet). The opening shows them under tracing paper; About, the paper lifted.
# site.json's about "portrait" and "portraitAlt" (about_portrait, style.css .about-portrait):
# assets/images/about/portrait.webp, the opening's photo (1200 x 1600, the largest there is)
# made WIDE, 3600 x 1600 (WebP, 0.95), so a window's width is filled without blowing the photo
# up (the user's asks, the same day: blown up to the window's width it looked poor, its grain
# grown into blotches, and smoothed it still did, soft; and its bottom was cut): the photo at
# its own size in the middle, all of its height, in grays, its grain smoothed ALONG the motion
# (a gaussian of 4px across, 1px down, so the streaks stay), and its left and right edges
# carried on outward as the motion's own streaks (each row's outer 24 columns, softened down
# the farther they go: 1 + distance/25 px), crossfaded into the photo over its outer 140px.
# A wide window shows the whole figure about at the photo's own size (1600 px tall into ~840:
# a pixel for each of a Retina screen's), and from 768px style.css draws it 1.3 times that,
# grown up from its foot (--portrait-zoom; the user's ask: too much empty wall over the head,
# the words may overlap it), with a fine grain over it drawn at the screen's own size. (Made in
# Chrome's canvas from opening.jpg.) False: none.
ABOUT_PORTRAIT = True
# About as a story in dots (since 2026-12-13, the user's ask: "About page 새로 바뀐 나의 디자인
# 시스템을 고려해서 다시 디자인해줘. 까치와 감의 스토리텔링을 나에 대한 소개에 자연스럽게 녹여내줘",
# the portrait's page dropped, the old design not to be kept): the page is the opening's story
# told slowly, three steps, each a line or two at the left while, at the right, one figure in the
# site's dots stays in the window and changes as the steps go by: the magpie (where the user
# grew up), the persimmon (what they make), POP! (what they'll do with your products); then the
# Q&A in the same two columns. site.json's about "story" ({"figure", "lead", "text"}),
# about_story, assets/js/about.js, templates/about-story.html, style.css "About as a story".
# The figures' dots: ABOUT_FIGURES. While on, the paragraph, portrait, globe, sheets and the
# logo under the Q&A (the flags above) are not drawn. False: About as it was.
ABOUT_STORY = True
ABOUT_FIGURES = {
    "magpie": "assets/about/magpie-pied.json",         # the waiting screen's, pied (figures.py)
    "persimmon": "assets/about/persimmon-dots.json",   # tools/about/figures.py
    "pop": "assets/about/pop-dots.json",               # tools/about/figures.py
}
# About as a film (since 2026-12-13, the user's ask: "About 페이지를 오프닝 에니메이션처럼 영화처럼
# 에니메이션을 보여주는 방식으로 바꿔줘", and their pick: it plays by itself, as a film): the story
# above told as Home's opening is, on a black screen a window tall at the page's top, under the
# clear header: the magpie's dots lighting up out of focus and beating its wings while the first
# step's words go by, its spin into the orange persimmon, which turns slowly through the second
# step's, and with the last step's line the swell, the burst, "Pop!", and the burn to white,
# out of which the screen develops back into a still (below). The film (ABOUT_FILM_VIDEO) and its
# subtitles' times (ABOUT_FILM_CUES) are tools/about/film.py's, made from site.json's story; the
# words are set over the film by the page, as subtitles (about_film, assets/js/about-film.js,
# style.css "About as a film"). Since later the same evening (the user's ask: "이 About
# 에니메이션을 원하면 언제든 다시 볼 수 있는 시스템으로. 지금은 Q&A 로 완전히 넘어가버려서. 그리고
# 에니메이션이 진행되고 있을때, 멈추거나 뒤로 갈 수 있도록 기능을 추가해줘") the screen stays: at the
# white it develops back into a still of the magpie (ABOUT_FILM_STILL) with Replay, the Q&A
# under it; a click on the picture pauses it while it plays, Play then in Replay's place (until
# 2026-12-14 it had a player's bar too: a line to drag along, Back, Pause, Next and the time).
# Until then the Q&A developed in its place. The film has been drawn as pixels since 2026-12-14
# (3600 x 2250, its dots on whole pixels, no grain in its black: tools/about/film.py). Where the film
# can't play (reduced motion, no video playing by itself, too slow to start) the story is the
# page of steps above (ABOUT_STORY's), which is also what screen readers read. Needs ABOUT_STORY.
# False: the story as steps, as before.
ABOUT_FILM = True
ABOUT_FILM_STILL = 3.3     # s into the film: the frame it rests on once played, the magpie's wings up
ABOUT_FILM_VIDEO = "assets/images/about/film.mp4"
ABOUT_FILM_CUES = "assets/about/film.json"
# The film's one button (since 2026-12-14, the user's ask: "이 재생 바 없애줘. 영상이 다 재생되고 나면
# 다시 재생 아이콘만 띄워줘"; from the evening before, a line to drag along, previous, pause / play /
# replay and next, and the time, at first the words Back / Play / Next): Replay once it has
# played, Play while the visitor holds it, nothing while it plays; solid on a 16-unit square,
# drawn in the text's color; Replay a ring and the site's arrowhead, its line 1.4px as the
# arrow's (since 2026-12-14, the arrows made one: a heavier ring and a solid head before). And
# in its place while it plays, the site's arrow (ARROW_ON's) pointing down to the Q&A, a sign
# there's more below (since 2026-12-14, the user's ask: "에니메이션이 진행되는 중에도 화면을 내릴 수
# 있다는 걸 알 수 있는 방법", then, of the screen made 90% of the window and "Q&A" and an arrow at
# its corner, tried side by side: "화면은 줄이지 말고 꽉 채워줘. 대신 하단에 아래방향 화살표를 넣어주고,
# Q&A 글자는 빼줘"), quiet (style.css: "화살표가 너무 잘보이지 않게. 에니메이션보다 시선을 끌지 않게").
FILM_ICONS = {
    "play": '<svg class="icon-play" viewBox="0 0 16 16" aria-hidden="true" focusable="false">'
            '<path d="M4 2v12l10-6z"/></svg>',
    "replay": '<svg class="icon-replay" viewBox="0 0 16 16" aria-hidden="true" focusable="false">'
              '<path d="M2.5 9.4a5.5 5.5 0 1 0 5.5-5.5M11.2.7 8 3.9l3.2 3.2" fill="none" '
              'stroke="currentColor" stroke-width="1.12"/></svg>',
    "down": '<svg class="icon-down" viewBox="0 0 12 12" aria-hidden="true" focusable="false">'
            '<path d="M6 .5V11M1.75 6.75 6 11l4.25-4.25" fill="none" stroke="currentColor" '
            'stroke-width="1.2"/></svg>',
}
LOADING_ATTRS = {"lazy": 'loading="lazy"', "eager": "", "high": 'fetchpriority="high"'}
# Old addresses that now live elsewhere: /contact/ was a menu item and is now About's Contact
# label, with the footer's links under it.
# Each becomes <old>/index.html, which sends the visitor on (build_redirects).
REDIRECTS = {"contact": ("/about/#contact", "Contact")}
if not HOME_TRACK:
    REDIRECTS["work"] = ("/", "Work")  # Work is the first page (HOME_TRACK)

# Locked projects (since 2026-11-28, the user's ask: NBCUniversal's work is a large company's,
# so it's shown to the recruiters who ask for it, with a password, and kept from everyone
# else). A project with "locked": true in content/projects.json keeps its title, statement, and
# facts on its page, and in place of its hero and sections has a password field
# (lock_section, assets/js/lock.js). Its hero and sections, and their images, are kept out of
# the site and its repo, in PRIVATE_DIR/<slug>/ (page.json: {"hero": ..., "blocks": [...]},
# as they'd be in projects.json, and the images beside it); `python3 build.py lock <slug>`
# renders them as the page would and seals them with the password into LOCK_FOLDER/<slug>/,
# which is all the site serves: lock.json (the salt and the count), page.bin (the hero and
# sections), and 01.bin, 02.bin... (the images). Sealed: AES-256-CTR, then HMAC-SHA256 over
# it (encrypt-then-MAC), with two keys from the password by PBKDF2-SHA256, LOCK_ITERATIONS
# rounds; openssl (macOS's own) and the standard library here, the browser's Web Crypto there.
# Without the password the files say nothing, so they can be public. Run it again with
# another password to change it.
LOCK_FOLDER = "assets/locked"
PRIVATE_DIR = (os.environ.get("PORTFOLIO_PRIVATE")
               or os.path.join(os.path.dirname(ROOT), "Private"))
LOCK_ITERATIONS = 600_000
LOCK_MIN_PASSWORD = 10
LOCK_MIME = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
             ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif"}

PLACEHOLDER_RE = re.compile(r"\[PLACEHOLDER[^\]]*\]")
LINK_RE = re.compile(r"\[([^\]]+)\]\(((?:https?://|mailto:|/)[^)\s]*)\)")
EMPHASIS_RE = re.compile(r"\*([^*]+)\*")  # *words* in Work's sentence, in the accent face
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
NUMBER_RE = re.compile(r"^-?\d+(?:\.\d+)?$")
YEAR_RE = re.compile(r"\b(?:19|20)\d\d\b")


class BuildError(Exception):
    """A problem in the content or templates, explained in plain words."""


# ---------------------------------------------------------------------------
# Small helpers

def esc(text):
    return html.escape(str(text), quote=True)


def exists(rel):
    return os.path.isfile(os.path.join(ROOT, rel))


def url_for(rel):
    return "/" + quote(rel)


def media_path(src, folder):
    """'cover.webp' means <folder>/cover.webp. Anything with a slash is from the site root."""
    src = str(src)
    return src.lstrip("/") if "/" in src else f"{folder}/{src}"


def placeholder_rel(rel):
    """Where the gray stand-in for a missing file goes: cover.webp -> cover.placeholder.svg."""
    return os.path.splitext(rel)[0] + ".placeholder.svg"


def small_copy(rel):
    """The smaller copy next to an image, if there is one: 001-small.jpg for 001.jpg, and for
    001.webp either 001-small.webp or 001-small.jpg (the Mac's sips, which `python3 build.py
    images` uses, reads WebP and AVIF but can't write them)."""
    stem, ext = os.path.splitext(rel)
    for candidate in dict.fromkeys((ext, ".jpg")):
        if exists(stem + SMALL_SUFFIX + candidate):
            return stem + SMALL_SUFFIX + candidate
    return None


def small_target(rel, size):
    """How `python3 build.py images` sizes an image's smaller copy, as sips arguments, or None if
    the image is small enough already."""
    if rel.startswith(ARCHIVE_FOLDER + "/"):
        if max(size) > ARCHIVE_SMALL_SIDE * SMALL_WORTH:
            return ["-Z", str(ARCHIVE_SMALL_SIDE)]
        return None
    return ["--resampleWidth", str(SMALL_WIDTH)] if size[0] > SMALL_WIDTH * SMALL_WORTH else None


def archive_first_screen(n):
    """The Archive images to load right away: the first row, for the most columns there are
    (rows fill from left to right since 2026-11-13; until then columns filled from top to
    bottom, so it was the top one in each column)."""
    return set(range(min(n, max(ARCHIVE_COLUMNS))))


def grid_cols(cols):
    """An Archive-style grid's columns (on phones, from 768px) as style.css reads them."""
    return f"--cols-phone: {cols[0]}; --cols-desktop: {cols[1]}"


def cell_sizes(wide, cols, size=None, cell=None, fit=None):
    """An Archive-style grid cell's image sizes attribute: its share of the window on phones
    and from 768px, two columns' worth where it's wide. With the image's size and its row's
    shape (cell, a column's width over its height, on phones and from 768px), an image wider
    than its cell's shape, cropped to fill it (not "fit": "contain"), shows that much wider than
    the cell, its height filling the cell's, and the sizes says so: told only the cell's width,
    the browser took the 800px smaller copy, too low for the cell's height, and enlarged it
    blurred (2026-11-30, the user's ask: Archive 007, a wide photo in a tall cell)."""
    grow = (1, 1)
    if size and cell and fit != "contain":
        grow = tuple(max(1, size[0] / size[1] / (c * (2 if w else 1)))
                     for w, c in zip(wide, cell))
    phone, desktop = ((2 if w else 1) * 100 / c * g for w, c, g in zip(wide, cols, grow))
    return f"(min-width: 768px) {desktop:.0f}vw, {phone:.0f}vw"


def need(obj, key, where):
    if not isinstance(obj, dict) or obj.get(key) in (None, ""):
        raise BuildError(f'{where}: "{key}" is missing.')
    return obj[key]


def link(href, label_html, cls="", rel="noopener"):
    """An <a> tag. href and label_html must already be escaped.
    External links and PDFs open in a new tab and say so to screen readers. CSS ends them in a
    ↗ hung on their last word (.link-end), which keeps on one line with it, so the arrow never
    wraps alone. A label with markup in it is kept whole, so no tag is split. An internal link
    whose words end in " →" (since 2026-12-14) has the site's arrow drawn after its last word
    in the font's → place (.link-on), as every other arrow on the site is drawn."""
    attrs = f' class="{cls}"' if cls else ""
    is_pdf = href.lower().endswith(".pdf")
    if is_pdf or href.startswith(("http://", "https://")):
        note = "PDF, opens in a new tab" if is_pdf else "opens in a new tab"
        label_html = label_html.strip()
        head, space, tail = ("", "", label_html) if "<" in label_html else label_html.rpartition(" ")
        return (f'<a{attrs} href="{href}" target="_blank" rel="{rel}">{head}{space}'
                f'<span class="link-end">{tail}</span>'
                f'<span class="visually-hidden"> ({note})</span></a>')
    if label_html.endswith(" →") and "<" not in label_html:
        head, space, tail = label_html[:-2].rpartition(" ")
        label_html = f'{head}{space}<span class="link-on">{tail}</span>'
    return f'<a{attrs} href="{href}">{label_html}</a>'


def inline(text):
    """Escape text, turn [label](url) into links, and highlight [PLACEHOLDER] notes."""
    out = esc(text)
    out = LINK_RE.sub(lambda m: link(m.group(2), m.group(1)), out)
    return PLACEHOLDER_RE.sub(lambda m: f'<mark class="placeholder">{m.group(0)}</mark>', out)


def figure(kind, inner, caption):
    cap = f'<figcaption class="caption">{inline(caption)}</figcaption>' if caption else ""
    return f'<figure class="media {kind}">{inner}{cap}</figure>'


def archive_link(item, hidden=False):
    """An Archive image's "link" ({"label", "url"}, optional; since 2026-11-25, the user's ask:
    the full project's PDF for work that's on Archive as images alone), after its date in the
    lightbox, where it's never cut short. hidden: in text only the lightbox shows (the map's),
    so out of the page's Tab order; main.js puts it back in once it's in the lightbox."""
    if not item.get("link"):
        return ""
    a = link(esc(item["link"]["url"]), esc(item["link"].get("label") or "See full project"))
    return a.replace("<a ", '<a tabindex="-1" ', 1) if hidden else a


def embed_url(url):
    """Turn a YouTube or Vimeo page URL into its embeddable player URL."""
    m = re.search(r"(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed/)([\w-]{11})", url)
    if m:
        return f"https://www.youtube-nocookie.com/embed/{m.group(1)}"
    m = re.search(r"vimeo\.com/(?:video/)?(\d+)", url)
    if m:
        return f"https://player.vimeo.com/video/{m.group(1)}?dnt=1"
    return url


# Folders under assets/ kept with the site's files but not copied to the site: the user's own
# Midjourney clips (assets/Opening), made for an opening on 2026-12-11 that was taken away the
# same day (the user's ask); the clips are theirs, kept, 5.5 MB not served. (Since 2026-12-12 the
# site has no opening at all: every one so far taken away, the user's ask, to make a new one.)
ASSET_SOURCES = {"assets/Opening"}


# The magpie flying in dots (since 2026-12-12, the user's ask, the all-white version for waiting
# screens): tools/magpie-flight/flap.py --data writes its frames here, assets/js/flight.js draws
# them on a canvas. Where it shows: the screen while a locked page opens (lock_section, lock.js)
# and the 404 (build_404).
FLIGHT_DATA = "assets/logo/magpie-flight.json"
# (both small, 240px, in its fine dots, as first made: the user's ask, "처음 보여준 픽셀 아트는
# 좀 더 디테일한데"; for an hour that evening a coarser one, about 31 dots long, flap.py --unit
# 1.6, magpie-flight-small.json, so its dots would read as dots at that size)
FLIGHT_MARGIN = 2   # dots of room round the bird for its glow (flight.js's MARGIN)

# Home's mark (since 2026-12-13, the user's Figma frames "Home — 1440 · hover off / on", after
# the headline's draft 3: "헤더 상단 바에 검은 선을 없애고, 홈화면에서는 헤더의 로고를 없애되 다른
# 화면에서는 헤더에 로고를 보여줘. 커서가 올라가면 pop! 이 드로록"): in place of Work's sentence, the
# waiting screen's magpie in dots (FLIGHT_DATA), large, in the middle from the page's top, its
# raised wing up among the header's links (the header clear there, with no logo on this page),
# beating its wings all the while; under the pointer it swells and bursts, its dots flying out,
# and POP! in the display face's halftone dots (HOME_MARK_POP; DM Serif Display since
# 2026-12-13, Bodoni Moda before) springs out of it (the user's asks,
# later the same day: "평소에는 새가 계속 날갯짓을 하게. POP! 글자 더 크게, 새의 크기를 고려해서 POP의
# 크기도 키워줘. 새에서 팝으로 전환될때 터지는 효과가 연상되게"; for its first hours the bird held
# its wings up, frame 1, and turned into a smaller POP!, 48 dots wide, dot by dot as a flip-dot
# sign's). One dot a cell, the bird's and POP!'s alike, 11px at 1440px (8px until the user's
# "새가 이미지 부분을 침범해도 되니까 새와 팝을 더 꽉차게 키워줘", the same evening): the bird
# fills the mark as it holds its wings up, and its wing down reaches over the tiles under it;
# POP! (64 by 22 dots in DM Serif Display, 63 by 21 in Bodoni Moda, a little wider than the
# bird) in the mark's middle. The mark's sizes
# are style.css's (Home's mark), as home-mark.js reads them. home_mark,
# assets/js/home-mark.js, style.css "Home's mark". The sentence stays, for screen readers and
# the page without JavaScript. False: the sentence as before.
HOME_MARK = True
HOME_MARK_POP = "tools/home/pop-dots.json"   # tools/home/sample-pop.js's, 20 dots tall
# Since 2026-12-13 evening the bird is no longer the waiting screen's dots but its own: modeled
# in 3D, lit from the upper left, seen a little from the front and above so both wings show,
# and set in five glyphs by how dark it is in each cell (tools/home/magpie3d.py; the user's ask,
# with a pin of birds set in glyphs from a film of real flight: "홈화면에 있는 에니메이션이 좀 더
# 이렇게 퀄리티가 있음 좋겠어"). 20 frames a beat at 24 fps. None: the waiting screen's dots.
HOME_MARK_GLYPHS = "assets/logo/magpie-glyphs.json"
# Then the same bird in the site's dots (round, sized by cover and light, black feathers in ink
# and white in light gray, as About's), on one grid that is the band itself, moving across it
# through the beat as the user placed it in their Figma frames, slower (magpie3d.py --band; the
# user's asks: "너무 빨리 움직여 좀 늦춰줘", "픽셀 디자인은 로고와 다른 곳에 쓰인 픽셀스타일로
# 통일해줘", "왼쪽 오른쪽 위 아래로 날갯짓에 따라 위치가 바뀌는데"). The bird Home draws: this,
# or HOME_MARK_GLYPHS, or None for the waiting screen's dots. Since "까치가 입체적이여서 이상해
# 2d 로", its frames are the site's flat magpie, side on (magpie3d.py --band --flat).
HOME_MARK_BIRD = "assets/logo/magpie-home.json"
HOME_MARK_FRAME = 0        # drawn first and kept with reduced motion: the wings up (1 for the dots)
# Home's name (since 2026-12-14, in place of Home's mark; the user's pick of four drafts, B,
# "B로 하되, [the role's bar] 이 부분은 없애줘. 그리고 이름에 까치와 픽셀 연관된 인터렉션을
# 넣어줘"): the site's name in the display face, gutter to gutter, the grid right under it, the
# header's logo back as on every page. Rising in once. Its interaction (the user's pick of three
# drafts, "3번째꺼 마음에 들어", after the push in dots looked rough: "그저 안이쁠뿐"): under the
# pointer the logo's dot magpie (HOME_NAME_BIRD, the logo's drawing on 28 columns, its wingbeat)
# flies out of the logo, big, and with the pointer, over the name and up through the header, and
# the letters, whole, bend aside round it and spring back behind it. Once a tab it flies across
# by itself, so the name shows what it does; a tap does so on a touch screen. home_name, assets/js/home-name.js, style.css "Home's name".
# Over HOME_MARK; False: Home's mark, or the sentence.
# Off since 2026-12-14 night (the user: "차라리 오프닝 에니메이션이랑 이어지게 하는 건 어때? 이전의
# 내용들은 지우고", and of the big name, "없애기"); the code kept, True brings it back.
HOME_NAME = False
HOME_NAME_BIRD = "assets/logo/magpie-dots-flap.json"
# Home's stage (since 2026-12-14 night, the user's ask: "팝! 터지고나서 흰색화면으로 전환된 다음,
# 오프닝에 있던 까치가 흰 화면 위에서 똑같이 나는 걸로, 대신 유저가 흰 화면에서 마우스를 움직이면 까치가
# 그쪽 방향으로 살짝 당겨지는 느낌으로. 뭔가 아주 간단한 게임 인터렉션처럼 재미있는 요소를 넣을 수
# 있을거같아. 여러 아이디어로 시안 보여줘"): Home's first screen a white stage a window tall, under
# the clear header, where the opening film's magpie (HOME_STAGE: its dots, tools/opening/stage.py)
# flies on as it did in the film, where the film had it, its wingbeat the film's; the pointer
# pulls it a little toward itself. The film's white so gives way to the same bird on the page.
# And it eats: the pointer holds a little persimmon, a click sets it down, the magpie pecks it and
# it bursts, "Pop!" (the user's pick of four games, "2번이 좋다!"). An arrow down to the work at
# its foot. home_stage, assets/js/home-stage.js, style.css "Home's stage". A TRIAL of five looks
# for it ("비주얼적으로 예쁘고 트랜디하게 해줘. 시안들을 먼저 보여줘"), flipped by a switch at the top
# of the window (or the keys 1 to 5, or ?look=1 to 5; kept for the tab): html[data-look].
# 1 Sticker, 2 Halftone, 3 Big type, 4 Floor, 5 Flash (home-stage.js says what each does); the
# bar down to 2, 4 and 5 since the user's "2,4,5 번 보여줘".
# None: Home's top as before.
HOME_STAGE = "assets/images/opening/stage.json"
# Home with no art (since 2026-12-14 night, the user's ask: "홈화면 아트없이 프로젝트 바로 보여주는
# 걸로 우선 수정해줘"): the work's grid right under the header, nothing over it, no stage, no
# mark, no name, no sentence. Over HOME_NAME, HOME_STAGE and HOME_MARK, whose code and files are
# kept; False brings back whichever of them is on. The opening still plays before it (OPENING).
# Under HOME_SNOW when it is on (2026-12-15, for an afternoon): the grid the second section.
HOME_PLAIN = True
# Home's snow (since 2026-12-15, the user's pick of three drafts laid over Home after
# meliketurgut.com's gummies under powdered sugar, each one of Clack's materials: "스노우 버전 좋다";
# then "배경에 work 섹션은 스크롤을 내리면 있는걸로 섹션을 구분해줘"): Home's first screen, a window
# tall under the clear header, is a field of fresh snow in the site's dots, the name ("snowName"
# in site.json's "home") pressed into it and lying under it in ink; the pointer brushes the snow
# aside into ridges, a press leaves a print (with Clack's Squeaky Snow's sound from then on),
# flakes keep falling and it fills back in. Its note at the lower left ("snow" in site.json's
# "home"), a switch at the lower right (Snow on / off: it melts, and snows again), an arrow down
# to the work, which is the next section. home_snow, assets/js/home-snow.js, style.css "Home's
# snow". Over HOME_PLAIN, HOME_NAME, HOME_STAGE and HOME_MARK. False: Home as HOME_PLAIN has it.
# Under it a light grey ground, the name in ink on it, so the opening's white burns out into the
# snow (a black ground was tried: the snow's thin places read as a grey screen over it).
# Off since later the same day (the user: "음 일단은 촌스러워. 완성본에서는 빼줘"): Home as
# HOME_PLAIN has it, the grid right under the header; the code and its text kept, True brings it back.
HOME_SNOW = False
HOME_STAGE_SWITCH = """<script>
(() => {
  // (down to three since the user's "2,4,5 번 보여줘": 1 Sticker and 3 Big type out of the bar)
  const names = ["Halftone", "Floor", "Flash"];
  const keys = ["2", "4", "5"];
  const root = document.documentElement;
  let v = new URLSearchParams(location.search).get("look");
  try { if (v === null) v = sessionStorage.getItem("home-look"); } catch {}
  if (!keys.includes(v)) v = "2";
  let bar = null;
  const set = (k) => {
    v = k;
    root.dataset.look = k;
    try { sessionStorage.setItem("home-look", k); } catch {}
    if (bar) bar.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(keys[i] === k)));
  };
  set(v);
  addEventListener("DOMContentLoaded", () => {
    bar = document.createElement("div");
    bar.className = "stage-switch";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Home stage trial");
    names.forEach((n, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = keys[i] + " " + n;
      b.addEventListener("click", (e) => { e.stopPropagation(); set(keys[i]); });
      bar.append(b);
    });
    document.body.append(bar);
    set(v);
  });
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
    if (keys.includes(e.key)) set(e.key);
  });
})();
</script>
"""


def flight_src(rel=FLIGHT_DATA):
    return f"{url_for(rel)}?v={file_version(rel)}"


def flight_script():
    return (f'<script src="/assets/js/flight.js?v={file_version("assets/js/flight.js")}" '
            'defer></script>')


def flight_canvas(rel=FLIGHT_DATA):
    """The canvas flight.js draws the magpie on, its width and height the bird's dots with
    their margin, so it takes its shape before the dots come."""
    try:
        with open(os.path.join(ROOT, rel)) as f:
            d = json.load(f)
        w, h = d["cols"] + 2 * FLIGHT_MARGIN, d["rows"] + 2 * FLIGHT_MARGIN
    except (OSError, ValueError, KeyError):
        w, h = 62, 57
    return (f'<canvas class="flight" data-flight="{flight_src(rel)}" width="{w}" height="{h}" '
            'aria-hidden="true"></canvas>')


def file_version(rel):
    """Short content hash, appended to CSS/JS URLs so browsers pick up changes."""
    try:
        with open(os.path.join(ROOT, rel), "rb") as f:
            return hashlib.md5(f.read()).hexdigest()[:8]
    except FileNotFoundError:
        return "0"


def placeholder_svg(width, height, title, label, dark=False):
    """A soft gray block with the project name, and the file it's waiting for underneath. A shade
    under the tracing paper (since 2026-11-23, style.css's --color-fill); neutral grays on the
    white page from 2026-11-14, warm, #e6e5df, for the off-white page before. dark=True (the
    opening's picture, since 2026-11-24) is a deep gray, so that it shows through the sheet as
    a picture would."""
    size = round(min(min(width, height) / 18, width * 1.5 / max(len(title), 1)))  # long names shrink
    fill, ink, note = ("#4a4945", "#a8a7a1", "#8a8984") if dark else ("#e2e1db", "#5e5d59", "#86857f")
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}">\n'
        f'<rect width="100%" height="100%" fill="{fill}"/>\n'
        '<g font-family="-apple-system, \'Helvetica Neue\', Arial, sans-serif" text-anchor="middle">\n'
        f'<text x="50%" y="50%" font-size="{size}" font-weight="500" fill="{ink}">'
        f'{esc(title)}</text>\n'
        f'<text x="50%" y="50%" dy="{round(size * 1.4)}" font-size="{round(size * 0.45)}" '
        f'fill="{note}">{esc(label)}</text>\n'
        '</g>\n</svg>\n'
    )


def num(v):
    """A number for an SVG attribute: one decimal at most, no trailing zero."""
    return f"{v:.1f}".rstrip("0").rstrip(".")


def wrap(text, chars):
    """Words in lines of at most chars characters (a mono's lines: every letter one width)."""
    lines, line = [], ""
    for word in text.split():
        if line and len(line) + 1 + len(word) > chars:
            lines.append(line)
            line = word
        else:
            line = f"{line} {word}" if line else word
    return lines + [line] if line else lines


class Poster:
    """About's Q&A as a poster (ABOUT_POSTER): one SVG, drawn in its own units (w x h) and
    shown as big as one screen allows, so every piece keeps its place at any size. Two layers:
    under the paper (deep: soft, faint, as a print seen through tracing paper) and over it
    (ink). The text is in the site's faces: IBM Plex Mono, whose every letter is 0.6 of its
    size across, so its lines are wrapped here, and Source Serif Display. Ids carry the
    poster's key, so the wide and tall posters can share a page."""
    MONO = 0.6

    def __init__(self, key, w, h):
        self.key, self.w, self.h = key, w, h
        self.deep, self.ink, self.defs = [], [], []

    def id(self, name):
        return f"qp-{self.key}-{name}"

    def put(self, svg, deep=False):
        (self.deep if deep else self.ink).append(svg)

    def mono(self, x, y, text, size, width=None, anchor="start", lead=1.4, cls="", caps=True,
             deep=False):
        """Mono text from its first baseline at y, wrapped to width; the last baseline."""
        t = text.upper() if caps else text
        lines = wrap(t, max(int(width / (self.MONO * size)), 1)) if width else [t]
        step = size * lead
        spans = "".join(f'<tspan x="{num(x)}" dy="{num(step) if i else 0}">{esc(line)}</tspan>'
                        for i, line in enumerate(lines))
        end = f' text-anchor="{anchor}"' if anchor != "start" else ""
        self.put(f'<text class="qp-mono{" " + cls if cls else ""}" x="{num(x)}" y="{num(y)}" '
                 f'font-size="{num(size)}"{end}>{spans}</text>', deep)
        return y + step * (len(lines) - 1)

    def serif(self, x, y, text, size, italic=False, anchor="start", cls="", deep=False):
        end = f' text-anchor="{anchor}"' if anchor != "start" else ""
        kind = " is-italic" if italic else ""
        self.put(f'<text class="qp-serif{kind}{" " + cls if cls else ""}" x="{num(x)}" '
                 f'y="{num(y)}" font-size="{num(size)}"{end}>{esc(text)}</text>', deep)

    def path(self, d, cls="qp-line", deep=False):
        self.put(f'<path class="{cls}" d="{d}"/>', deep)

    def rect(self, x, y, w, h, cls, rx=0, deep=False):
        r = f' rx="{num(rx)}"' if rx else ""
        self.put(f'<rect class="{cls}" x="{num(x)}" y="{num(y)}" width="{num(w)}" '
                 f'height="{num(h)}"{r}/>', deep)

    def cross(self, x, y, arm, cls="qp-line"):
        self.path(f"M{num(x - arm)} {num(y)}H{num(x + arm)}M{num(x)} {num(y - arm)}V{num(y + arm)}",
                  cls)

    def checker(self, x, y, s):
        """A small square, two of its quarters filled, as a print's registration patch."""
        h = s / 2
        self.rect(x, y, s, s, "qp-line")
        self.rect(x, y, h, h, "qp-fill")
        self.rect(x + h, y + h, h, h, "qp-fill")

    def head(self, x, y, w, no, question, size):
        """A question's heading: a filled square, its number (01°), the question, a line
        under them all; the line's y."""
        s = size * 0.62
        self.rect(x, y - s, s, s, "qp-fill")
        at = x + s + size * 0.55
        self.mono(at, y, f"{no:02d}°", size)
        at += self.MONO * size * 4.5
        last = self.mono(at, y, question, size, width=x + w - at)
        rule = last + size * 0.65
        self.path(f"M{num(x)} {num(rule)}H{num(x + w)}")
        return rule

    def frame(self, x, y, w, h, label=None, size=11, arm=9):
        """A frame drawn on the sheet: its lines run past its corners, a + at each; its label,
        [1], in its middle."""
        self.path(f"M{num(x - arm)} {num(y)}H{num(x + w + arm)}M{num(x - arm)} {num(y + h)}"
                  f"H{num(x + w + arm)}M{num(x)} {num(y - arm)}V{num(y + h + arm)}"
                  f"M{num(x + w)} {num(y - arm)}V{num(y + h + arm)}")
        if label:
            self.mono(x + w / 2, y + h / 2 + size * 0.35, label, size, anchor="middle")

    def rows(self, x, y, w, items, size, h, gap, stack=False):
        """Rows in rounded outlines, a name at the left and its value at the right (stacked:
        the value under the name); the y under the last."""
        for name, value in items:
            self.rect(x, y, w, h, "qp-line", rx=min(h * 0.22, 8))
            if stack:
                self.mono(x + size * 0.8, y + h / 2 - size * 0.25, name, size)
                self.mono(x + size * 0.8, y + h / 2 + size * 1.05, value, size, cls="is-quiet")
            else:
                base = y + h / 2 + size * 0.36
                self.mono(x + size * 0.8, base, name, size)
                self.mono(x + w - size * 0.8, base, value, size, anchor="end", cls="is-quiet")
            y += h + gap
        return y - gap

    def pills(self, cx, y, words, size, gap):
        """Words standing up the page in pills, one over the next on a line, a ring at its
        end; the y at the ring's foot."""
        pw, pad = size * 1.9, size * 0.9
        for i, word in enumerate(words):
            ph = len(word) * self.MONO * size + 2 * pad
            if i:
                self.path(f"M{num(cx)} {num(y - gap)}V{num(y)}")
            self.rect(cx - pw / 2, y, pw, ph, "qp-pill", rx=pw / 2)
            self.put(f'<text class="qp-mono" font-size="{num(size)}" text-anchor="middle" '
                     f'dy="0.36em" transform="translate({num(cx)} {num(y + ph / 2)}) rotate(90)">'
                     f'{esc(word.upper())}</text>')
            y += ph + gap
        r = size * 0.6
        self.path(f"M{num(cx)} {num(y - gap)}V{num(y)}")
        self.put(f'<circle class="qp-line" cx="{num(cx)}" cy="{num(y + r)}" r="{num(r)}"/>'
                 f'<circle class="qp-fill" cx="{num(cx)}" cy="{num(y + r)}" r="{num(r * 0.4)}"/>')
        return y + 2 * r

    def ring(self, cx, cy, r, text, size):
        """Words round a ring, twice, a dot after each, a ring inside, and an X across all."""
        rid = self.id("ring")
        words = esc(" · ".join([text.upper()] * 2) + " · ")
        self.defs.append(f'<path id="{rid}" d="M{num(cx - r)} {num(cy)}a{num(r)} {num(r)} 0 1 1 '
                         f'{num(2 * r)} 0a{num(r)} {num(r)} 0 1 1 {num(-2 * r)} 0"/>')
        self.put(f'<text class="qp-mono" font-size="{num(size)}"><textPath href="#{rid}" '
                 f'textLength="{num(2 * math.pi * r)}" lengthAdjust="spacing">{words}</textPath>'
                 '</text>')
        inner = r - size * 0.55
        self.put(f'<circle class="qp-line" cx="{num(cx)}" cy="{num(cy)}" r="{num(inner)}"/>')
        d = (r + size * 2.2) * math.cos(math.radians(45))
        self.path(f"M{num(cx - d)} {num(cy - d)}L{num(cx + d)} {num(cy + d)}"
                  f"M{num(cx + d)} {num(cy - d)}L{num(cx - d)} {num(cy + d)}")

    def image(self, x, y, w, h, href):
        """An image printed on the sheet in grays, multiplied in, in a frame."""
        gray = self.id("gray")
        if not any(gray in d for d in self.defs):
            self.defs.append(f'<filter id="{gray}"><feColorMatrix type="saturate" values="0"/>'
                             '</filter>')
        self.put(f'<image class="qp-print" href="{esc(href)}" x="{num(x)}" y="{num(y)}" '
                 f'width="{num(w)}" height="{num(h)}" preserveAspectRatio="xMidYMid slice" '
                 f'filter="url(#{gray})"/>')
        self.frame(x, y, w, h, arm=7)

    def net(self, cx, y, names, middle, size, spread):
        """Fields as boxes in a row, each joined to one middle under them by a dashed line;
        the middle's name under it. The y under it."""
        h = size * 2.1
        node = y + h + size * 3.6
        n = len(names)
        for i, name in enumerate(names):
            bx = cx + (i - (n - 1) / 2) * spread
            bw = len(name) * self.MONO * size + size * 1.6
            self.rect(bx - bw / 2, y, bw, h, "qp-line")
            self.mono(bx, y + h / 2 + size * 0.36, name, size, anchor="middle")
            self.path(f"M{num(bx)} {num(y + h)}L{num(cx)} {num(node - 7)}", "qp-line qp-dash")
        self.put(f'<circle class="qp-line" cx="{num(cx)}" cy="{num(node)}" r="7"/>')
        self.cross(cx, node, 12)
        return self.mono(cx, node + size * 2.4, middle, size, anchor="middle")

    def dims(self, x, y, w, years, size, widths, notes=True):
        """Years along a dimension line, spaced by the time between them: at each a slash and
        a short upright, the year over the line, its note under it, wrapped to its width."""
        ys = [int(a) for a, _ in years]
        span = max(ys[-1] - ys[0], 1)
        self.path(f"M{num(x)} {num(y)}H{num(x + w)}")
        for i, ((year, note), width) in enumerate(zip(years, widths)):
            at = x + (int(year) - ys[0]) / span * w
            self.path(f"M{num(at - 5)} {num(y + 5)}L{num(at + 5)} {num(y - 5)}"
                      f"M{num(at)} {num(y - 9)}V{num(y + 9)}")
            last = i == len(years) - 1
            anchor, tx = ("end", at - 4) if last else ("start", at + 4)
            self.mono(tx, y - 9, year, size, anchor=anchor)
            if notes:
                self.mono(tx, y + size * 2, note, size, width=width, anchor=anchor,
                          cls="is-quiet")

    def logo(self, x, y, w, parts, cls, deep=False):
        (x0, y0, lw, lh), shapes = parts
        self.put(f'<svg class="{cls}" x="{num(x)}" y="{num(y)}" width="{num(w)}" '
                 f'height="{num(w * lh / lw)}" viewBox="{num(x0)} {num(y0)} {num(lw)} {num(lh)}">'
                 f'{shapes}</svg>', deep)

    def sheet(self, cols, rows, inset=10, inner=34):
        """A drawing sheet's border: a thin outer line, a heavy inner one, and between them
        its zones, numbered across (1, 2, 3) and lettered down (A, B, C), as a drawing's
        are, so a part can be found by its place."""
        w, h = self.w, self.h
        self.rect(inset, inset, w - 2 * inset, h - 2 * inset, "qp-line")
        self.rect(inner, inner, w - 2 * inner, h - 2 * inner, "qp-line qp-heavy")
        band = inner - inset
        mid = inset + band / 2 + 4
        size = band * 0.42
        across, down = (w - 2 * inner) / cols, (h - 2 * inner) / rows
        for i in range(cols):
            x = inner + i * across
            if i:
                self.path(f"M{num(x)} {num(inset)}V{num(inner)}M{num(x)} {num(h - inner)}"
                          f"V{num(h - inset)}")
            for y in (mid, h - inset - band / 2 + 4):
                self.mono(x + across / 2, y, str(i + 1), size, anchor="middle", cls="is-quiet")
        for i in range(rows):
            y = inner + i * down
            if i:
                self.path(f"M{num(inset)} {num(y)}H{num(inner)}M{num(w - inner)} {num(y)}"
                          f"H{num(w - inset)}")
            for x in (inset + band / 2, w - inset - band / 2):
                self.mono(x, y + down / 2 + 4, "ABCDEFGH"[i], size, anchor="middle",
                          cls="is-quiet")

    def title_block(self, x, y, w, h, cells, size):
        """The sheet's title block: a row of cells under a heavy line, each a small label
        over its value (cells: (width, label, value, kind), kind "big" for a value in the
        display face, or a callable drawing into the cell)."""
        self.path(f"M{num(x)} {num(y)}H{num(x + w)}", "qp-line qp-heavy")
        at = x
        for i, (cw, label, value, kind) in enumerate(cells):
            if i:
                self.path(f"M{num(at)} {num(y)}V{num(y + h)}")
            if label:
                self.mono(at + size, y + size * 1.7, label, size * 0.8, cls="is-quiet")
            if callable(kind):
                kind(at, y, cw, h)
            elif kind == "big":
                self.serif(at + size * 0.9, y + h - size * 1.1, value, h * 0.56)
            elif value:
                self.mono(at + size, y + h - size * 1.2, value, size)
            at += cw

    def bubble(self, x, y, r, label, size):
        self.put(f'<circle class="qp-line qp-paper" cx="{num(x)}" cy="{num(y)}" r="{num(r)}"/>')
        self.mono(x, y + size * 0.36, label, size, anchor="middle")

    def grid(self, xs, labels, top, foot, r, size, dims=None, dim_y=None):
        """Column lines, dash and dot, each from its bubble at the top down the sheet, and
        under the bubbles a chain of dimensions between them (dims: the x of each stop),
        each length in the drawing's units."""
        for x, label in zip(xs, labels):
            self.path(f"M{num(x)} {num(top + r)}V{num(foot)}", "qp-line qp-center")
            self.bubble(x, top, r, label, size)
        if dims and dim_y:
            self.path(f"M{num(dims[0])} {num(dim_y)}H{num(dims[-1])}")
            for x in dims:
                self.path(f"M{num(x - 5)} {num(dim_y + 5)}L{num(x + 5)} {num(dim_y - 5)}"
                          f"M{num(x)} {num(dim_y - 9)}V{num(dim_y + 9)}")
            for a, b in zip(dims, dims[1:]):
                self.mono((a + b) / 2, dim_y - 7, str(round(b - a)), size * 0.8, anchor="middle")

    def dtitle(self, x, y, w, no, text, size, sheet="000"):
        """A drawing's title, as an architect titles one: a circle, its number over the
        sheet's, its middle line running on under the title, heavy, a thin line under that;
        the title over the line, wrapped (its last line just over it). y is the line's."""
        r = size * 1.4
        cx = x + r
        self.put(f'<circle class="qp-line qp-paper" cx="{num(cx)}" cy="{num(y)}" r="{num(r)}"/>')
        self.path(f"M{num(cx - r)} {num(y)}H{num(x + w)}", "qp-line qp-heavy")
        self.path(f"M{num(cx + r)} {num(y + 4)}H{num(x + w)}")
        self.mono(cx, y - r * 0.24, f"{no:02d}", size * 0.78, anchor="middle")
        self.mono(cx, y + r * 0.66, sheet, size * 0.78, anchor="middle")
        tx = cx + r + size * 0.6
        t = text.upper()
        lines = wrap(t, max(int((x + w - tx) / (self.MONO * size)), 1))
        first = y - size * 0.55 - (len(lines) - 1) * size * 1.3
        self.mono(tx, first, " ".join(lines), size, width=x + w - tx, lead=1.3)
        return y + r

    def table(self, x, y, w, fractions, header, rows, size, h):
        """A schedule, as a drawing's door or room schedule: a header row between heavy lines,
        then a row a line, columns ruled; the y under it."""
        xs = [x]
        for f in fractions:
            xs.append(xs[-1] + f * w)
        n = len(rows) + 1
        self.path(f"M{num(x)} {num(y)}H{num(x + w)}M{num(x)} {num(y + h)}H{num(x + w)}",
                  "qp-line qp-heavy")
        for i in range(2, n + 1):
            self.path(f"M{num(x)} {num(y + i * h)}H{num(x + w)}")
        for cx in xs:
            self.path(f"M{num(cx)} {num(y)}V{num(y + n * h)}")
        for i, cells in enumerate([header] + rows):
            for j, cell in enumerate(cells):
                mid = y + i * h + h / 2
                if isinstance(cell, (list, tuple)):
                    self.mono(xs[j] + size * 0.6, mid - size * 0.2, cell[0], size)
                    self.mono(xs[j] + size * 0.6, mid + size * 1.1, cell[1], size,
                              cls="is-quiet")
                else:
                    self.mono(xs[j] + size * 0.6, mid + size * 0.36, cell, size,
                              cls="is-quiet" if i == 0 else "")
        return y + n * h

    def levels(self, x0, x1, base, items, unit, size, note_x, width):
        """Levels, as a drawing's section marks its floors: a line, dash and dot, a level a
        year, each its height above the first by the years between (unit a year), a mark
        on it (▽) with the year, and its note over the line, wrapped up from it."""
        first = int(items[0][0])
        for year, note in items:
            y = base - (int(year) - first) * unit
            self.path(f"M{num(x0)} {num(y)}H{num(x1)}", "qp-line qp-center")
            t = x0 + 10
            self.put(f'<path class="qp-fill" d="M{num(t - 7)} {num(y - 11)}H{num(t + 7)}'
                     f'L{num(t)} {num(y)}Z"/>')
            self.mono(t + 12, y - 4, year, size)
            lines = wrap(note.upper(), max(int(width / (self.MONO * size)), 1))
            self.mono(note_x, y - 5 - (len(lines) - 1) * size * 1.3, note, size, width=width,
                      lead=1.3, cls="is-quiet")

    def walls(self, x, y, w, h, t):
        """A room in section: its walls t thick, cut, so hatched between two lines."""
        hid = self.id("hatch")
        if not any(hid in d for d in self.defs):
            self.defs.append(f'<pattern id="{hid}" width="7" height="7" patternUnits='
                             '"userSpaceOnUse" patternTransform="rotate(45)">'
                             '<path class="qp-hatch" d="M0 0V7"/></pattern>')
        self.put(f'<path fill="url(#{hid})" fill-rule="evenodd" d="M{num(x)} {num(y)}h{num(w)}'
                 f'v{num(h)}h{num(-w)}ZM{num(x + t)} {num(y + t)}v{num(h - 2 * t)}'
                 f'h{num(w - 2 * t)}v{num(-(h - 2 * t))}Z"/>')
        self.rect(x, y, w, h, "qp-line")
        self.rect(x + t, y + t, w - 2 * t, h - 2 * t, "qp-line")

    def north(self, x, y, r, size):
        """A north arrow: a circle, an arrow through it, half filled, N over it."""
        self.put(f'<circle class="qp-line" cx="{num(x)}" cy="{num(y)}" r="{num(r)}"/>'
                 f'<path class="qp-fill" d="M{num(x)} {num(y - r * 1.25)}L{num(x + r * 0.45)} '
                 f'{num(y + r * 0.7)}L{num(x)} {num(y + r * 0.35)}Z"/>'
                 f'<path class="qp-line" d="M{num(x)} {num(y - r * 1.25)}L{num(x - r * 0.45)} '
                 f'{num(y + r * 0.7)}L{num(x)} {num(y + r * 0.35)}"/>')
        self.mono(x + r + size * 0.5, y + size * 0.36, "N", size)

    def svg(self, cls):
        soft = self.id("soft")
        return (f'<svg class="qp-svg {cls}" viewBox="0 0 {self.w} {self.h}" aria-hidden="true" '
                f'focusable="false"><defs><filter id="{soft}" x="0" y="0" width="{self.w}" '
                f'height="{self.h}" filterUnits="userSpaceOnUse"><feGaussianBlur '
                f'stdDeviation="3"/></filter>{"".join(self.defs)}</defs>'
                f'<g class="qp-deep" filter="url(#{soft})">{"".join(self.deep)}</g>'
                f'<g class="qp-ink">{"".join(self.ink)}</g></svg>')


def render(name, **values):
    """Fill {{ key }} slots in templates/<name>. Values are inserted as-is (already HTML)."""
    with open(os.path.join(TEMPLATE_DIR, name), encoding="utf-8") as f:
        text = f.read()

    def fill(m):
        key = m.group(1)
        if key not in values:
            raise BuildError(f"templates/{name}: nothing to put in {{{{ {key} }}}}.")
        return str(values[key])

    return re.sub(r"\{\{\s*(\w+)\s*\}\}", fill, text)


def load_json(name):
    try:
        with open(os.path.join(CONTENT_DIR, name), encoding="utf-8") as f:
            return json.load(f)
    except FileNotFoundError:
        raise BuildError(f"content/{name} is missing.")
    except json.JSONDecodeError as e:
        raise BuildError(
            f"content/{name}, line {e.lineno}, column {e.colno}: {e.msg}. "
            "Look for a missing comma or quote near there.")


# ---------------------------------------------------------------------------
# Reading image and video dimensions (so <img> gets width/height and the page
# doesn't shift while loading). Handles PNG, JPEG, GIF, WebP, AVIF, SVG, MP4.

_size_cache = {}


def media_size(rel):
    path = os.path.join(ROOT, rel)
    st = os.stat(path)
    key = (rel, st.st_mtime_ns, st.st_size)
    if key not in _size_cache:
        try:
            with open(path, "rb") as f:
                _size_cache[key] = _read_size(f, rel)
        except (OSError, struct.error, IndexError, ValueError):
            _size_cache[key] = None
    return _size_cache[key]


def _read_size(f, rel):
    head = f.read(32)
    if head.startswith(b"\x89PNG"):
        return struct.unpack(">II", head[16:24])
    if head[:6] in (b"GIF87a", b"GIF89a"):
        return struct.unpack("<HH", head[6:10])
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return _webp_size(f)
    if head[:2] == b"\xff\xd8":
        return _jpeg_size(f)
    if head[4:8] == b"ftyp":
        if head[8:12] in (b"avif", b"avis", b"mif1"):
            return _avif_size(f)
        return _mp4_size(f)
    if rel.lower().endswith(".svg"):
        return _svg_size(f)
    return None


def _webp_size(f):
    f.seek(12)
    chunk = f.read(30)
    kind, data = chunk[:4], chunk[8:]
    if kind == b"VP8 ":
        w, h = struct.unpack("<HH", data[6:10])
        return w & 0x3FFF, h & 0x3FFF
    if kind == b"VP8L":
        bits = int.from_bytes(data[1:5], "little")
        return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
    if kind == b"VP8X":
        return int.from_bytes(data[4:7], "little") + 1, int.from_bytes(data[7:10], "little") + 1
    return None


def _jpeg_size(f):
    f.seek(2)
    while True:
        byte = f.read(1)
        while byte and byte != b"\xff":
            byte = f.read(1)
        while byte == b"\xff":
            byte = f.read(1)
        if not byte:
            return None
        marker = byte[0]
        if marker == 0x01 or 0xD0 <= marker <= 0xD8:
            continue
        length = struct.unpack(">H", f.read(2))[0]
        if 0xC0 <= marker <= 0xCF and marker not in (0xC4, 0xC8, 0xCC):
            f.read(1)
            h, w = struct.unpack(">HH", f.read(4))
            return w, h
        f.seek(length - 2, 1)


def _boxes(f, start, end):
    """Yield (type, payload_start, box_end) for ISO-BMFF boxes (AVIF, MP4)."""
    pos = start
    while pos + 8 <= end:
        f.seek(pos)
        size, kind = struct.unpack(">I4s", f.read(8))
        payload = pos + 8
        if size == 1:
            size = struct.unpack(">Q", f.read(8))[0]
            payload += 8
        elif size == 0:
            size = end - pos
        if size < 8:
            return
        yield kind, payload, pos + size
        pos += size


def _find_boxes(f, start, end, path):
    for kind, payload, stop in _boxes(f, start, end):
        if kind == path[0]:
            if len(path) == 1:
                yield payload
            else:
                skip = 4 if kind == b"meta" else 0  # "meta" carries a version/flags header
                yield from _find_boxes(f, payload + skip, stop, path[1:])


def _avif_size(f):
    end = os.fstat(f.fileno()).st_size
    sizes = []
    for payload in _find_boxes(f, 0, end, [b"meta", b"iprp", b"ipco", b"ispe"]):
        f.seek(payload + 4)
        sizes.append(struct.unpack(">II", f.read(8)))
    return max(sizes, key=lambda s: s[0] * s[1]) if sizes else None


def _mp4_size(f):
    end = os.fstat(f.fileno()).st_size
    for payload in _find_boxes(f, 0, end, [b"moov", b"trak", b"tkhd"]):
        f.seek(payload)
        version = f.read(1)[0]
        f.seek(payload + (88 if version == 1 else 76))
        w, h = struct.unpack(">II", f.read(8))
        if w and h:
            return w >> 16, h >> 16
    return None


def _svg_size(f):
    f.seek(0)
    tag = re.search(r"<svg\b[^>]*>", f.read(4096).decode("utf-8", "ignore"))
    if not tag:
        return None
    tag = tag.group(0)
    w = re.search(r'\swidth="([\d.]+)(?:px)?"', tag)
    h = re.search(r'\sheight="([\d.]+)(?:px)?"', tag)
    if w and h:
        return round(float(w.group(1))), round(float(h.group(1)))
    vb = re.search(r'viewBox="[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)[ ,]+([\d.]+)"', tag)
    if vb:
        return round(float(vb.group(1))), round(float(vb.group(2)))
    return None


# ---------------------------------------------------------------------------
# Content checks

def validate(site, items):
    """Stop on content problems that would break the site; return softer warnings."""
    for key in ("name", "role", "title", "description", "email", "linkedin", "github",
                "resume", "about"):
        need(site, key, "content/site.json")
    if not isinstance(items, list) or not items:
        raise BuildError("content/projects.json should be a list of items: [ {...}, {...} ].")

    warnings, seen = [], set()
    allowed = ", ".join(f'"{c}"' for c in CATEGORIES)
    for i, p in enumerate(items, 1):
        where = f"content/projects.json (item {i})"
        category = need(p, "category", where)
        if (not isinstance(category, list) or not category
                or any(c not in CATEGORIES for c in category)):
            raise BuildError(f'{where}: "category" should list one or more of {allowed}, '
                             'like ["digital", "brand"].')
        if not isinstance(p.get("featured", False), bool):
            raise BuildError(f'{where}: "featured" should be true or false.')
        if not isinstance(p.get("wide", False), bool):
            raise BuildError(f'{where}: "wide" should be true or false.')
        if p.get("grade", "light") not in ("light", "clean", "grain"):
            raise BuildError(f'{where}: "grade" should be "light", "clean" or "grain", '
                             'or left out.')
        order = p.get("order")
        if isinstance(order, bool) or not isinstance(order, (int, float)):
            raise BuildError(f'{where}: "order" should be a number (lower numbers show first).')
        if p.get("todo"):
            warnings.append(f'{where}: {p["todo"]}.')
        if "slug" not in p:  # no page of its own: its tile opens the lightbox
            need(p, "title", where)
            if p.get("featured") and HOME_TRACK:
                raise BuildError(f'{where}: "featured" needs a "slug", because a Home card '
                                 "opens the project's page.")
            if "page" in p:  # a page of its works, not a case study (build_collection)
                page = p["page"]
                if not SLUG_RE.match(str(page)):
                    raise BuildError(f'{where}: page "{page}" should use only lowercase letters, '
                                     'numbers, and hyphens, like "editorial".')
                if page in seen:
                    raise BuildError(f'{where}: "{page}" is used twice.')
                seen.add(page)
                if "intro" in p:  # words over the works (build_collection)
                    intro = p["intro"] if isinstance(p["intro"], list) else [p["intro"]]
                    if not intro or not all(isinstance(a, dict) and a.get("label")
                                            and a.get("body") for a in intro):
                        raise BuildError(f'{where}: "intro" should be the words to put over the '
                                         'works, like {"label": "On branding", '
                                         '"body": "A sentence or two."}.')
                gallery = need(p, "gallery", where)
                if (not isinstance(gallery, list) or not gallery
                        or not all(isinstance(g, dict) and g.get("src") for g in gallery)):
                    raise BuildError(f'{where}: "gallery" should list its works, like '
                                     '[{"src": "poster.webp", "caption": "A poster", '
                                     '"alt": "..."}].')
                for k, g in enumerate(gallery, 1):  # a work's loop, as on Archive (grid_cell)
                    at = f'{where}, "gallery" work {k} ("{g["src"]}")'
                    for key in ("motion", "cellMotion"):
                        if key in g and not (isinstance(g[key], str)
                                             and g[key].lower().endswith(COVER_VIDEO_EXTS)):
                            raise BuildError(f'{at}: "{key}" should be a video\'s file name in '
                                             f'quotes, like "editorial-dots.mp4".')
                    if "cell" in g and not (isinstance(g["cell"], str) and g["cell"] != g["src"]):
                        raise BuildError(f'{at}: "cell" should be the file name of a detail of '
                                         f'the work, in quotes, like "editorial-dots-cell.jpg".')
                    if "cellMotion" in g and not (g.get("cell") and g.get("motion")):
                        raise BuildError(f'{at}: "cellMotion" goes with a "cell" and a "motion".')
                    if "after" in g:  # words between the rows (build_collection)
                        after = g["after"] if isinstance(g["after"], list) else [g["after"]]
                        if not after or not all(isinstance(a, dict) and a.get("label")
                                                and a.get("body") for a in after):
                            raise BuildError(f'{at}: "after" should be the words to put under '
                                             'its row, like {"label": "On branding", '
                                             '"body": "A sentence or two."}.')
                continue
            images = need(p, "images", where)
            if not isinstance(images, list) or not images:
                raise BuildError(f'{where}: "images" should list one or more files, '
                                 'like ["poster.webp"].')
            continue
        slug = need(p, "slug", where)
        if not SLUG_RE.match(str(slug)):
            raise BuildError(f'{where}: slug "{slug}" should use only lowercase letters, '
                             'numbers, and hyphens, like "light-life".')
        if slug in seen:
            raise BuildError(f'{where}: slug "{slug}" is used twice.')
        seen.add(slug)
        where = f"content/projects.json ({slug})"
        need(p, "title", where)
        need(need(p, "cover", where), "src", where)
        words = len(PLACEHOLDER_RE.sub("", need(p, "oneLiner", where)).split())
        if words > MAX_ONE_LINER_WORDS:
            warnings.append(f"{slug}: the one-liner is {words} words "
                            f"(aim for {MAX_ONE_LINER_WORDS} or fewer).")
        roles = p.get("roles", [])
        if not isinstance(roles, list) or not all(isinstance(r, str) for r in roles):
            raise BuildError(f'{where}: "roles" should be a list, like ["Art direction"].')
        for key in ("team", "timeline"):
            value = p.get(key)
            if value is not None and not isinstance(value, str) and not (
                    isinstance(value, list) and all(isinstance(v, str) for v in value)):
                raise BuildError(f'{where}: "{key}" should be text, like "2 designers, 3 engineers", '
                                 'or a list of it.')
        # A project's page shows Role, Team, and Timeline (since 2026-11-09): a "year" left over
        # from before shows nowhere, so say so.
        if "year" in p:
            warnings.append(f'{slug}: "year" isn\'t shown on the project page any more; put it in '
                            '"timeline", like "8 weeks, 2026".')
        meta = p.get("meta") or {}
        if not isinstance(meta, dict):
            raise BuildError(f'{where}: "meta" should be like {{ "link": null }}.')
        site_link = meta.get("link")
        if site_link is not None and not (
                isinstance(site_link, dict) and isinstance(site_link.get("url"), str)
                and site_link["url"].startswith(("http://", "https://"))
                and isinstance(site_link.get("label") or "", str)):
            raise BuildError(f'{where}: "meta.link" should be like {{ "label": "typelab.ink", '
                             '"url": "https://typelab.ink" }, the address in full (from '
                             'https://), or null to hide it.')
        # Facts the project page no longer shows: say so, so none go missing quietly. (Tools
        # went on 2026-11-05; Service, which replaced it, on 2026-11-06, back to Role.)
        for old, there in (("meta.tools", "tools" in meta), ("meta.service", "service" in meta)):
            if there:
                warnings.append(f'{slug}: "{old}" isn\'t shown on the project page; put it in '
                                '"roles".')

    if not seen:
        raise BuildError('content/projects.json needs at least one project with a "slug".')
    # Only Home's track shows "featured" (HOME_TRACK); Work's grid shows everything, in "order".
    featured = sum(bool(p.get("featured")) for p in items)
    if HOME_TRACK and not featured:
        raise BuildError('content/projects.json needs at least one item with "featured": true, '
                         "or Home has no cards.")
    if HOME_TRACK and not MIN_FEATURED <= featured <= MAX_FEATURED:
        warnings.append(f"{featured} projects are featured on Home "
                        f"(aim for {MIN_FEATURED} to {MAX_FEATURED}).")

    if not exists(site["resume"]):
        warnings.append(f"{site['resume']} not found, so the Resume link won't work yet.")
    if not site.get("siteUrl"):
        warnings.append('"siteUrl" in content/site.json is empty. Netlify fills it in when it '
                        "builds the site; for any other host, set it to the site's address, so "
                        "link previews show the image and the sitemap is made.")
    return warnings


def validate_archive(images):
    """Stop on problems in content/archive.json that would break the page."""
    if not isinstance(images, list):
        raise BuildError("content/archive.json should be a list of images: [ {...}, {...} ].")
    ids, names = set(), {}
    for i, image in enumerate(images, 1):
        where = f"content/archive.json (item {i})"
        number = need(image, "id", where)
        src = need(image, "src", where)
        if isinstance(number, bool) or not isinstance(number, (str, int)):
            raise BuildError(f'{where}: "id" should be a number in quotes, like "009".')
        if not isinstance(src, str):
            raise BuildError(f'{where}: "src" should be a file name in quotes, like "009.jpg".')
        if str(number) in ids:
            raise BuildError(f'{where}: id "{number}" is used twice.')
        ids.add(str(number))
        # Two entries can't share a file name, even with different endings (001.jpg and
        # 001.webp): they'd show the same image, or share one gray stand-in.
        name = os.path.splitext(media_path(src, ARCHIVE_FOLDER))[0].lower()
        if name in names:
            j = names[name]
            raise BuildError(f'{where}: "src" "{src}" has the same name as item {j}\'s '
                             f'("{images[j - 1]["src"]}"). Give each image its own name.')
        names[name] = i
        if not isinstance(image.get("project", ""), str):
            raise BuildError(f'{where}: "project" should be a name in quotes, like "Palette".')
        extra = image.get("link")
        if extra is not None and not (
                isinstance(extra, dict) and isinstance(extra.get("url"), str)
                and extra["url"].startswith(("https://", "http://", "/"))
                and isinstance(extra.get("label", ""), str)):
            raise BuildError(f'{where}: "link" should be {{ "label": "See full project", '
                             f'"url": "https://..." }}.')
        motion = image.get("motion")  # a loop over the image in its cell (grid_cell)
        if motion is not None:
            if not (isinstance(motion, str) and motion.lower().endswith(COVER_VIDEO_EXTS)):
                raise BuildError(f'{where}: "motion" should be a video\'s file name in quotes, '
                                 f'like "026.mp4".')
            if image.get("cycle"):
                raise BuildError(f'{where}: an image with a "motion" can\'t have a "cycle" too.')
        # A detail of the image for its cell, and of its loop (grid_cell, crop.py).
        detail, detail_motion = image.get("cell"), image.get("cellMotion")
        if detail is not None and not (isinstance(detail, str) and detail != src):
            raise BuildError(f'{where}: "cell" should be the file name of a detail of the image, '
                             f'in quotes, like "{os.path.splitext(src)[0]}-cell.jpg".')
        if detail_motion is not None:
            if not (detail and motion):
                raise BuildError(f'{where}: "cellMotion" goes with a "cell" and a "motion".')
            if not (isinstance(detail_motion, str)
                    and detail_motion.lower().endswith(COVER_VIDEO_EXTS)):
                raise BuildError(f'{where}: "cellMotion" should be a video\'s file name in '
                                 f'quotes, like "026-cell.mp4".')
    # "cycle": the ids of other images that take turns in this one's cell (archive_frames).
    hosts, taken = set(), {}
    for i, image in enumerate(images, 1):
        cycle = image.get("cycle")
        if cycle is None:
            continue
        where = f'content/archive.json (item {i}, id "{image["id"]}"): "cycle"'
        if not (isinstance(cycle, list) and cycle and all(isinstance(c, str) for c in cycle)):
            raise BuildError(f'{where} should be a list of other images\' ids, like ["007"].')
        if len(cycle) > CYCLE_MAX - 1:
            raise BuildError(f'{where}: at most {CYCLE_MAX - 1} other images can share a cell.')
        hosts.add(str(image["id"]))
        for c in cycle:
            if c not in ids or c == str(image["id"]):
                raise BuildError(f'{where}: "{c}" is not another image\'s id in archive.json.')
            if c in taken:
                raise BuildError(f'{where}: "{c}" already takes turns in "{taken[c]}"\'s cell.')
            taken[c] = str(image["id"])
    for c, host in taken.items():
        if c in hosts:
            raise BuildError(f'content/archive.json: "{c}" takes turns in "{host}"\'s cell, so '
                             f'it can\'t have a "cycle" of its own.')


# ---------------------------------------------------------------------------
# The build

class Builder:
    def __init__(self, site, items, archive):
        self.site = site
        self.items = items             # everything on Work, in "order"
        self.projects = [p for p in items if "slug" in p]  # the ones with their own page
        # every Work item with a page: the projects, and those of many works ("page",
        # build_collection); Previous / Next run through these
        self.pages = [p for p in items if "slug" in p or p.get("page")]
        self.featured = [p for p in self.projects if p.get("featured")]  # the ones on Home
        self.archive = archive         # the images on Archive, in the file's order
        self.written = set()           # dist-relative paths this build produced
        self.missing_media = set()     # files the content mentions that don't exist yet
        self.placeholder_counts = {}   # page -> number of [PLACEHOLDER] notes left
        self.needs_small = set()       # large images shown without a smaller copy next to them
        self.warnings = []
        self.logo = None               # the header's logo, once read (header_logo)
        self.big_logo = None           # the footer's, once read (footer_logo)
        self.sheet = None              # the page's sheet number while a drawing sheet is built
        self.cover_page = False        # a project page opening on its work is being built (PROJECT_COVER)
        self.sheets_page = False       # and laid out as TypeLab's ("sheets": true)
        self.section_no = 0            # its sections so far, for their callouts

    # Output -----------------------------------------------------------------

    def write(self, rel, text):
        self.written.add(rel)
        path = os.path.join(DIST_DIR, rel)
        data = text.encode("utf-8")
        try:
            with open(path, "rb") as f:
                if f.read() == data:
                    return
        except FileNotFoundError:
            os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "wb") as f:
            f.write(data)

    def copy_assets(self):
        """Copy assets/ into dist/assets/, skipping files that haven't changed, and the folders
        in ASSET_SOURCES (what the site's files are made from, not served)."""
        for dirpath, dirnames, filenames in os.walk(ASSET_DIR):
            dirnames[:] = [d for d in dirnames if not d.startswith(".")
                           and os.path.relpath(os.path.join(dirpath, d), ROOT).replace(os.sep, "/")
                           not in ASSET_SOURCES]
            for name in filenames:
                if name.startswith("."):
                    continue
                src = os.path.join(dirpath, name)
                rel = os.path.relpath(src, ROOT).replace(os.sep, "/")
                dst = os.path.join(DIST_DIR, rel)
                self.written.add(rel)
                s = os.stat(src)
                try:
                    d = os.stat(dst)
                    if d.st_size == s.st_size and int(d.st_mtime) == int(s.st_mtime):
                        continue
                except FileNotFoundError:
                    os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copy2(src, dst)

    def remove_stale(self):
        """Delete anything in dist/ this build didn't produce (removed pages, old placeholders)."""
        for dirpath, _, filenames in os.walk(DIST_DIR, topdown=False):
            for name in filenames:
                path = os.path.join(dirpath, name)
                if os.path.relpath(path, DIST_DIR).replace(os.sep, "/") not in self.written:
                    os.remove(path)
            if dirpath != DIST_DIR and not os.listdir(dirpath):
                os.rmdir(dirpath)

    def page(self, rel, label, path, title, description, content, main_class,
             current=None, image=(None, None), noindex=False, footer=True):
        """footer=False leaves the contact footer off (Home). The body's data-page says which kind
        of page it is (home, work, project, archive, about, 404), for page-specific CSS."""
        s = self.site
        out = render(
            "base.html",
            page_name=current or label,
            page_title=esc(title),
            description=esc(description),
            head_meta=self.head_meta(path, title, description, image, noindex),
            css_version=file_version("assets/css/style.css"),
            js_version=file_version("assets/js/main.js"),
            cursor_css_version=file_version("assets/css/cursor.css"),
            cursor_js_version=file_version("assets/js/cursor.js"),
            # No accent face to preload since 2026-11-29: the words Work's sentence and About's
            # paragraph lean on (*...*) are set upright in the display face, as the rest (the
            # display face's italic from 2026-11-23, Kalnia before, preloaded where they were).
            accent_preload="",
            logo=self.header_logo(),
            work_count=self.menu_count(len(self.items), "project"),
            archive_count=self.menu_count(len(self.archive), "image"),
            # The résumé at the header's right end, where Contact was until 2026-11-13 (the
            # user's ask, as gougoucore's header has it): the PDF in a new tab, with its arrow,
            # as in the footer. Contact is the footer (#contact) on every page.
            resume_link=link(url_for(s["resume"]), "Resume", rel="noopener noreferrer"),
            work_url="/work/" if HOME_TRACK else "/",
            nav_work={"work": ' aria-current="page"', "project": ' aria-current="true"'}.get(current, ""),
            nav_archive=' aria-current="page"' if current == "archive" else "",
            nav_about=' aria-current="page"' if current == "about" else "",
            main_class=main_class,
            content=content,
            footer=self.footer() if footer else "",
        )
        self.write(rel, out)
        self.placeholder_counts[label] = len(PLACEHOLDER_RE.findall(content))

    def head_meta(self, path, title, description, image, noindex):
        base = (self.site.get("siteUrl") or "").rstrip("/")
        tags = []
        if noindex:
            tags.append('<meta name="robots" content="noindex">')
        elif base:
            tags.append(f'<link rel="canonical" href="{esc(base + path)}">')
        tags += [
            '<meta property="og:type" content="website">',
            f'<meta property="og:site_name" content="{esc(self.site["name"])}">',
            f'<meta property="og:title" content="{esc(title)}">',
            f'<meta property="og:description" content="{esc(description)}">',
        ]
        if base:
            tags.append(f'<meta property="og:url" content="{esc(base + path)}">')
        rel, alt = image
        if rel and exists(rel):
            tags.append(f'<meta property="og:image" content="{esc(base + url_for(rel))}">')
            size = media_size(rel)
            if size:
                tags.append(f'<meta property="og:image:width" content="{size[0]}">')
                tags.append(f'<meta property="og:image:height" content="{size[1]}">')
            if alt:
                tags.append(f'<meta property="og:image:alt" content="{esc(alt)}">')
        tags.append('<meta name="twitter:card" content="summary_large_image">')
        return "\n  ".join(tags)

    def og_image(self, project=None):
        """A project's "og" image if it has one, else its cover, if a JPG/PNG (what link previews
        accept), else the site image. "og" (since 2026-12-12, TypeLab's): a 1200x630 picture of
        the page's hero, as link previews crop to about 1.91:1 (TypeLab's portrait cover showed
        only a band across its middle)."""
        if project:
            cover = project.get("og") or project["cover"]
            rel = media_path(cover["src"], f"assets/images/{project['slug']}")
            if exists(rel) and rel.lower().endswith(OG_IMAGE_EXTS):
                return rel, cover.get("alt")
        og = self.site.get("ogImage") or {}
        return og.get("src"), og.get("alt")

    # The header (since 2026-11-13, after gougoucore.com's): Work and Archive with their counts at
    # the left, the logo in the middle, linking home, About and the résumé at the right (Contact
    # in the résumé's place until late on 2026-11-13). (From
    # 2026-11-10 to 2026-11-12 the name was at the left and LinkedIn, GitHub, and email icons at
    # the right, from the user's sketch; the footer has those links.)

    def header_logo(self):
        """The logo (assets/logo/logo-small.svg, made in another session on 2026-11-13: two
        sunbursts, side by side since the same day, their rays wedges since 2026-11-14), inline
        so it takes the header's color (read_logo). Until the file exists, the name stands in its
        place. Read once per build."""
        if self.logo is None:
            mark = (LOGO_MARK_SMALL if LOGO_MARK_SMALL and exists(LOGO_MARK_SMALL)
                    else LOGO_MARK)
            svg = (self.read_mark(mark, "site-logo", more=True, moving=True) if LOGO_MARK
                   else self.read_logo(HEADER_LOGO, "site-logo"))
            if svg is None:
                self.warnings.append(f"{LOGO_MARK or HEADER_LOGO} is missing, so "
                                     "the header shows the name in its place.")
                self.logo = f'<span class="identity-name">{esc(self.site["name"])}</span>'
            else:
                self.logo = f'{svg}<span class="visually-hidden">{esc(self.site["name"])}</span>'
        return self.logo

    def footer_logo(self):
        """The logo, large, at the footer's right (since 2026-11-13, after gougoucore.com's
        footer, whose right end is its header's logo, large): assets/logo/logo.svg, the cut with
        more rays, made for large sizes, inline as the header's is (read_logo).
        It repeats the header's, so screen readers skip it. Left out while the file is missing.
        From 768px its suns are called out (logo_key, FOOTER_KEY) since 2026-11-22.
        Since 2026-12-13 About's magpie in its place (FOOTER_PAIR; beside its persimmon for
        its first hour), as an image, decorative (alt=""), as the logo was skipped; the logo
        again while its file is missing. Read once per build.
        Since 2026-12-14 it flies in place while the pointer is on the footer (the user's ask:
        "Footer 에 있는 까치, Footer 섹션에 커서를 올리면 나는 에니메이션을 보여줘"): with its
        wingbeat beside it (NAME-flap.json, tools/logo/pair.py --magpie) it's inline, its paths
        as the file has them, the wingbeat as data-flap for main.js; the image as before
        without it."""
        if self.big_logo is None and FOOTER_PAIR and exists(FOOTER_PAIR):
            with open(os.path.join(ROOT, FOOTER_PAIR), encoding="utf-8") as f:
                svg = f.read()
            box = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg)
            w, h = box.groups() if box else ("112", "39")
            flap = re.sub(r"\.svg$", "-flap.json", FOOTER_PAIR)
            tags = re.findall(r'<path\b[^>]*/>', svg)
            if box and tags and exists(flap):
                self.big_logo = (f'<svg class="footer-logo is-pair" viewBox="0 0 {w} {h}" '
                                 f'style="aspect-ratio: {w} / {h}" aria-hidden="true" '
                                 f'focusable="false" data-flap="/{flap}?v={file_version(flap)}">'
                                 f'{"".join(tags)}</svg>')
            else:
                self.big_logo = (f'<img class="footer-logo is-pair" '
                                 f'src="{url_for(FOOTER_PAIR)}?v={file_version(FOOTER_PAIR)}" '
                                 f'alt="" width="{w}" height="{h}" loading="lazy" decoding="async">')
        if self.big_logo is None and LOGO_MARK:
            self.big_logo = self.read_mark(LOGO_MARK, "footer-logo", moving=True) or ""
            if not self.big_logo:
                self.warnings.append(f"{LOGO_MARK} is missing, so the footer has no logo.")
        if self.big_logo is None:
            parts = self.logo_parts(FOOTER_LOGO)
            if parts is None:
                self.warnings.append(f"{FOOTER_LOGO} is missing, so the footer has no logo.")
                self.big_logo = ""
            else:
                (x0, y0, w, h), shapes = parts
                key = self.logo_key(parts[0], dot=4.0) if FOOTER_KEY else ""
                self.big_logo = (f'<svg class="footer-logo{" has-key" if key else ""}" '
                                 f'viewBox="{x0:g} {y0:g} {w:g} {h:g}" aria-hidden="true" '
                                 f'focusable="false">{shapes}{key}</svg>')
        return self.big_logo

    def read_mark(self, rel, cls, more=False, moving=False):
        """The logo's mark (LOGO_MARK) as an inline <svg class="cls is-NAME">, NAME the file's
        (is-magpie-dots, is-magpie, is-kr), in the text color, its box's shape as its
        aspect-ratio, or None if the file is missing: its shapes as tools/logo/ draws them. Kr's
        file has three more r's under its first (class logo-more) that wind out when the
        header's is hovered; with more (the header's) they're kept, elsewhere left out
        (style.css's Header). moving (the header's, the footer's): its frames for when it's
        hovered, if it has them."""
        if not exists(rel):
            return None
        with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
            svg = f.read()
        box = re.search(r'viewBox="([^"]+)"', svg)
        tags = re.findall(r'<path\b[^>]*>', svg)
        if not box or not tags or not all(re.search(r'\bd="', t) for t in tags):
            raise BuildError(f"{rel}: expected an <svg viewBox=\"…\"> with <path d=\"…\"> shapes.")
        shapes = "".join(t for t in tags if more or "logo-more" not in t)
        name = os.path.splitext(os.path.basename(rel))[0]
        _, _, w, h = box.group(1).split()
        # The mark moving when hovered, its frames beside the file, for main.js to fetch: the
        # dot magpie beating its wings, the header's and the footer's (since 2026-12-12), as
        # NAME-flap.json (tools/logo/dots.py); the magpie in crescents pecking, the header's
        # (2026-12-11), as NAME-peck.json (tools/logo/peck.py).
        flap = f"{os.path.dirname(rel)}/{name}-flap.json"
        peck = f"{os.path.dirname(rel)}/{name}-peck.json"
        motion = ""
        if moving and len(tags) == 1:
            if exists(flap):
                motion = f' data-flap="/{flap}?v={file_version(flap)}"'
            elif more and exists(peck):
                motion = f' data-peck="/{peck}?v={file_version(peck)}"'
        return (f'<svg class="{cls} is-{name}" viewBox="{box.group(1)}" fill="currentColor" '
                f'style="aspect-ratio: {w} / {h}" aria-hidden="true" focusable="false"{motion}>'
                f'{shapes}</svg>')

    def read_logo(self, rel, cls):
        """A logo file's shapes as an inline <svg class="cls">, in the text color, or None if the
        file is missing. Since 2026-11-14 the logo's rays are filled wedges (thick at the sun,
        out to a hairline, as Kalnia's strokes run out), drawn as they are, so they grow with the
        logo; a file drawn in lines (stroke) instead, as the logo was until then, gets lines
        1px wide at any size."""
        if not exists(rel):
            return None
        with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
            svg = f.read()
        box = re.search(r'viewBox="([^"]+)"', svg)
        tags = re.findall(r'<path\b[^>]*>', svg)
        ds = [re.search(r'\bd="([^"]+)"', t) for t in tags]
        if not box or not tags or not all(ds):
            raise BuildError(f"{rel}: expected an <svg viewBox=\"…\"> with <path d=\"…\"> shapes.")
        shapes = "".join(f'<path d="{d.group(1)}"/>' for d in ds)
        paint = ('fill="none" stroke="currentColor" stroke-width="1"' if any("stroke=" in t for t in tags)
                 else 'fill="currentColor"')
        return (f'<svg class="{cls}" viewBox="{box.group(1)}" {paint} aria-hidden="true" '
                f'focusable="false">{shapes}</svg>')

    @staticmethod
    def menu_count(n, noun):
        """'(8)' after a header link, small and low (aria-hidden), and ', 8 projects' for screen
        readers."""
        return (f'<span class="menu-count" aria-hidden="true">({n})</span>'
                f'<span class="visually-hidden">, {n} {noun}{"" if n == 1 else "s"}</span>')

    # The footer (since 2026-11-13, after gougoucore.com's): a line over it, from the window's
    # left edge to its right; the header's links one under another at the left, the email,
    # LinkedIn, GitHub, and the résumé in a column beside them (the résumé under About in the
    # first column for a few hours on 2026-11-13; the copyright under them until late that day),
    # and the logo, large, at the right. (Until 2026-11-13 the email, LinkedIn, GitHub, and
    # Resume in a line under a rule, the copyright at the right.)

    def footer(self):
        s = self.site
        copyright = (s.get("copyright") or "").strip()  # empty or left out: none (off since 2026-11-13)
        mail = (f'        <p class="footer-mail">'
                f'{link(esc("mailto:" + s["email"]), esc(s["email"]))}</p>') if FOOTER_MAIL else ""
        menu = "" if FOOTER_MAIL else (
            f'      <ul class="footer-menu">\n{self.menu_links("        ")}\n      </ul>')
        return render(
            "footer.html",
            lists_class=" has-mail" if FOOTER_MAIL else "",
            menu=menu,
            mail=mail,
            contact_links=self.contact_links("          ", mail=not FOOTER_MAIL),
            copyright=f'        <p class="copyright">{esc(copyright)}</p>' if copyright else "",
            logo=("    " + self.footer_logo()) if self.footer_logo() else "",
        )

    def menu_links(self, indent):
        """The footer's first column: the header's Work, Archive, and About, with their counts,
        as gougoucore's footer repeats its header's links. (The résumé stood under About, where
        the header has Contact, for a few hours on 2026-11-13; it's in the contact column now.)"""
        items = [
            f'<a href="{"/work/" if HOME_TRACK else "/"}">Work'
            f'{self.menu_count(len(self.items), "project")}</a>',
            f'<a href="/archive/">Archive{self.menu_count(len(self.archive), "image")}</a>',
            '<a href="/about/">About</a>',
        ]
        return "\n".join(f"{indent}<li>{item}</li>" for item in items)

    def contact_links(self, indent, mail=True):
        """The email, LinkedIn, GitHub, and résumé links from content/site.json, for the
        footer's second column (the résumé moved here from the first late on 2026-11-13, the
        user's ask; until 2026-11-06 About's Contact section listed them too, one under
        another). mail=False leaves the email out (FOOTER_MAIL sets it large over them)."""
        s = self.site
        rel = "noopener noreferrer"
        items = [
            *([link(esc("mailto:" + s["email"]), esc(s["email"]))] if mail else []),
            link(esc(s["linkedin"]), "LinkedIn", rel=rel),
            link(esc(s["github"]), "GitHub", rel=rel),
            link(url_for(s["resume"]), "Resume", rel=rel),
        ]
        return "\n".join(f"{indent}<li>{item}</li>" for item in items)

    # Media ------------------------------------------------------------------

    def placeholder(self, rel, slot, title, box=None):
        """Write a labeled gray SVG in place of a missing file, the size of its slot unless
        box gives another. Returns (url, (w, h))."""
        width, height = box or PLACEHOLDER_SIZES[slot]
        ph_rel = placeholder_rel(rel)
        self.write(ph_rel, placeholder_svg(width, height, title, os.path.basename(rel),
                                           dark=slot == "opening"))
        self.missing_media.add(rel)
        return url_for(ph_rel), (width, height)

    @staticmethod
    def srcset(rel, size, sizes):
        """srcset and sizes for a smaller copy next to the file (001-small.jpg for 001.jpg; see
        small_copy), or "" if there isn't one."""
        small = small_copy(rel)
        small_size = small and media_size(small)
        if not small_size:
            return ""
        return (f'srcset="{url_for(small)} {small_size[0]}w, {url_for(rel)} {size[0]}w" '
                f'sizes="{sizes}"')

    def img(self, rel, alt, slot, title, loading="lazy", decorative=False, box=None, sizes=None):
        """decorative=True is for a repeat of an image already described elsewhere (alt="").
        box is the placeholder's (width, height), if not the slot's. sizes (how wide the image
        shows) lets the browser take a smaller copy of the file, if there is one."""
        if not alt and not decorative:
            self.warnings.append(f"{rel} has no alt text.")
        srcset = ""
        if exists(rel):
            size = media_size(rel)
            if size and sizes:
                srcset = self.srcset(rel, size, sizes)
                if not srcset and small_target(rel, size):
                    self.needs_small.add(rel)
            if not size:
                self.warnings.append(f"Couldn't read the size of {rel}, so the page may "
                                     "shift slightly while it loads.")
                size = PLACEHOLDER_SIZES[slot]
            src = url_for(rel)
        else:
            src, size = self.placeholder(rel, slot, title, box)
        attrs = [f'src="{src}"', srcset, f'alt="{esc(alt or "")}"', f'width="{size[0]}"',
                 f'height="{size[1]}"', LOADING_ATTRS[loading], 'decoding="async"']
        return f"<img {' '.join(a for a in attrs if a)}>"

    def video(self, b, folder, title, loading, where):
        alt = b.get("alt") or ""
        if not alt:
            self.warnings.append(f"{where}: a video block has no alt text.")
        if b.get("embed"):
            return (f'<div class="embed"><iframe src="{esc(embed_url(b["embed"]))}" '
                    f'title="{esc(alt or "Video")}" loading="lazy" '
                    'allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>')
        rel = media_path(need(b, "src", where), folder)
        if not exists(rel):
            return self.img(rel, f"{alt} (placeholder)", "wide", title, loading)
        w, h = media_size(rel) or PLACEHOLDER_SIZES["wide"]
        autoplay = b.get("autoplay") and not b.get("loop")
        attrs = [f'src="{url_for(rel)}"', f'width="{w}"', f'height="{h}"',
                 f'aria-label="{esc(alt)}"', "playsinline", "controls",
                 # an autoplaying one too (since 2026-12-12; "auto" fetched TypeLab's whole
                 # 32 MB video as the page opened): main.js asks for all of it a window before
                 # it comes on screen
                 'preload="metadata"']
        poster = media_path(b["poster"], folder) if b.get("poster") else None
        start = media_path(b["start"], folder) if autoplay and b.get("start") else None
        if start and exists(start):
            # an autoplaying video shows its own first frame until it plays, so nothing jumps as it
            # starts; main.js puts the poster back where it won't play (reduced motion, blocked)
            attrs.append(f'poster="{url_for(start)}"')
            if poster and exists(poster):
                attrs.append(f'data-still="{url_for(poster)}"')
        elif poster and exists(poster):
            attrs.append(f'poster="{url_for(poster)}"')
        if autoplay:
            # main.js plays it muted, on repeat, while on screen (unless reduced motion is on)
            attrs += ["muted", "loop", "data-autoplay"]
        if b.get("loop"):
            # main.js autoplays these while on screen (unless reduced motion is on)
            attrs += ["muted", "loop", "data-loop"]
        return f"<video {' '.join(attrs)}></video>"

    # Project blocks ---------------------------------------------------------

    def block(self, b, p, folder, hero=False):
        kind = b.get("type")
        where = f"content/projects.json ({p['slug']})"
        loading = "high" if hero else "lazy"
        if kind == "text":
            return self.text_block(b)
        inset = self.cover_page and b.get("size") == "inset"
        if kind == "image":
            rel = media_path(need(b, "src", where), folder)
            image = self.img(rel, b.get("alt"), "wide", p["title"], loading,
                             sizes=INSET_SIZES if inset else WIDE_SIZES)
            if self.cover_page and b.get("bar"):
                # a bar under it as the demo video's (since 2026-12-13, every page laid out as
                # TypeLab's: Light Life's pictures, from the window's edge to its edge), its shape
                # on the figure (--media-ratio), so a short window fits it whole (style.css)
                image += f'<p class="media-bar">{inline(b["bar"])}</p>'
                w, h = (exists(rel) and media_size(rel)) or PLACEHOLDER_SIZES["wide"]
                return self.beat_figure(self.beat("media-full", b, where), image, b).replace(
                    "<figure ", f'<figure style="--media-ratio: {w} / {h}" ', 1)
            return self.beat_figure(self.beat("media-full", b, where), image, b)
        if kind == "imagePair":
            images = b.get("images")
            if not isinstance(images, list) or len(images) != 2:
                raise BuildError(f'{where}: an "imagePair" block needs exactly two entries in "images".')
            imgs = "".join(
                self.img(media_path(need(i, "src", where), folder), i.get("alt"), "pair",
                         p["title"], loading, sizes=PAIR_SIZES)
                for i in images)
            return self.beat_figure(self.beat("media-pair", b, where),
                                    f'<div class="pair">{imgs}</div>', b)
        if kind == "video":
            video = self.video(b, folder, p["title"], loading, where)
            if self.cover_page and b.get("bar"):
                # a bar under it as the cells' (cells_block): two 1px lines, a few words (since
                # 2026-12-13, TypeLab's demo, the user's ask: "영상 하단에는 이 이미지처럼 선
                # 두줄과 간결한 설명을 넣어줘")
                video += f'<p class="media-bar">{inline(b["bar"])}</p>'
            return self.beat_figure(self.beat("media-full", b, where), video, b)
        if kind == "stage":
            return self.stage_block(b, p, folder, where)
        if kind == "impact":
            return self.impact_block(b, where)
        if kind == "prototype":
            band = "media-full prototype-band" + (" is-pair" if b.get("lamp") else "")
            return self.beat_figure(self.beat(band, b, where), self.prototype(b, where), b)
        if kind == "row":
            return self.row_block(b, p, folder, where)
        if kind == "grid":
            return self.grid_block(b, p, folder, where)
        if kind == "cells":
            return self.cells_block(b, folder, where)
        if kind == "chapters":
            return self.chapters_block(b, p, folder, where)
        if kind == "picks":
            return self.picks_block(b, folder, where)
        if kind == "play":
            return self.play_block(b, where)
        if kind == "set":
            return self.set_block(b, p, folder, where)
        if kind == "names":
            return self.names_block(b, where)
        if kind == "notes":
            return self.notes_block(b, where)
        if kind == "chapter":
            return self.chapter_block(b, where)
        raise BuildError(f'{where}: unknown block type "{kind}". Use text, row, image, '
                         'imagePair, set, names, notes, chapter, grid, cells, picks, chapters, video, stage, '
                         'impact, play or prototype.')

    BEAT_SIZES = ("full", "wide", "inset")
    BEAT_SIDES = ("left", "right")

    def beat(self, kind, b, where):
        """A block's classes on a page opening on its work (PROJECT_COVER; style.css lays them on
        the window's quarters, inside the page's margins): its "size", "full" (from the window's
        edge to its edge, the default for an image), "wide" (all four quarters) or "inset" (the
        middle two); its "band", "dark", on black from edge to edge, as the stage the work was
        shot on; and "frame": true, the site's 1px line round its pictures, for screens whose
        paper-like color would melt into the page. Elsewhere the kind alone."""
        size, band = b.get("size"), b.get("band")
        if size is not None and size not in self.BEAT_SIZES:
            raise BuildError(f'{where}: "size" should be "full", "wide" or "inset".')
        if band is not None and band != "dark":
            raise BuildError(f'{where}: "band" should be "dark".')
        if not self.cover_page:
            return kind
        return (kind + (f" is-{size}" if size in ("wide", "inset") else "")
                + (" is-dark" if band else "") + (" is-framed" if b.get("frame") else ""))

    def beat_figure(self, kind, inner, b):
        """A picture block's figure: its "caption" under it; on a page opening on its work, its
        "heading" and "body" instead if it has them, as a row's words (beat_words). Its "section"
        over it (section_title; since 2026-12-12, TypeLab's video, "Demo": the user's go-ahead to
        a review that found it the one sheet without a name)."""
        section = self.section_title(b)
        if section:
            kind += " has-section"
            inner = section + inner
        if self.cover_page and (b.get("heading") or b.get("body")):
            cap = f'<figcaption class="caption beat-words">{self.beat_words(b)}</figcaption>'
            return f'<figure class="media {kind}">{inner}{cap}</figure>'
        return figure(kind, inner, b.get("caption"))

    def stage(self, b, folder, where):
        """The black stage with a block's or hero's "loops" on it (stage_loops), the box round them
        saying what they show (stage_alt), and how wide they are side by side, in the box's
        heights: --span, and --span-phone, those a phone shows (style.css's .stage: the loops shrink
        together until they fit the box's width, never cut off at its sides, and the width to
        spare goes evenly round and between them; since 2026-12-11, the user's asks, of TypeLab's
        iMac and phone: "큰 화면에서는 두 제품이 너무 중앙에 붙어있어", "작은 화면에서는 화면들이
        잘려"). "split": true, each loop in a frame of its own, a 1px line of the paper between
        them, so loops of things of different sizes, each filling its frame, read as shots of
        their own and not as one scene where their sizes clash (since the same day, the user's
        ask, of the iMac and the phone on one black: "같은 거리에 있는 크기에 대한 인식이 잘
        안돼"; of the three ways shown, one floor at their real sizes and the phone nearer the eye
        the others)."""
        split = bool(b.get("split"))
        loops, span, span_phone = self.stage_loops(need(b, "loops", where), folder, where, split)
        if split:
            media = "".join(f'<div class="stage-cell{"" if phones else " is-desktop"}">{video}</div>'
                            for video, phones in loops)
        else:
            media = "".join(video for video, _ in loops)
        style = [f"--span: {span:.4g}", f"--span-phone: {span_phone or span:.4g}"] if span > 0 else []
        # "phoneZoom": on phones its loops that many times as large, past the window's sides if
        # need be, their middle kept (since 2026-12-13, TypeLab's hero, the user's ask of its iMac
        # on a phone, 330px across in a tall black band: "아이멕 화면을 약간 좀더 키워줘")
        zoom = float(b.get("phoneZoom", 1))
        if zoom != 1 and style:
            style.append(f"--phone-zoom: {zoom:g}")
        # "scale": from 768px its loops that many times as large as the stage would make them, a
        # little less than as large as fits (since 2026-12-13, TypeLab's hero, 0.95: the user's
        # ask of its iMac, "아이맥 화면 크기를 아주 조금만 줄여줘"; phones keep "phoneZoom")
        scale = float(b.get("scale", 1))
        if scale != 1 and style:
            style.append(f"--stage-scale: {scale:g}")
        crop = getattr(self, "stage_span_crop", 0.0)
        if crop and style:  # (its loops' width with their "cropTop" and "cropBottom" cut)
            style.append(f"--span-crop: {crop:.4g}")
        if split:
            style += [f"--cells: {len(loops)}", f"--cells-phone: {sum(1 for _, ph in loops if ph) or 1}"]
        attr = f' style="{"; ".join(style)}"' if style else ""
        cls = ("stage" + (" is-split" if split else "") + (" has-phone-zoom" if zoom != 1 and style else "")
               + (" has-crop" if crop and style else ""))
        return f'<div class="{cls}"{attr}{self.stage_alt(b, where)}>{media}</div>'

    def stage_loops(self, loops, folder, where, split=False):
        """Short silent loops of the work on the black stage, side by side on black (the tiles'
        stage, tools/tile-stage): each its "src" (an .mp4) over its still ("poster"), as tall as
        "height" times the stage's unit (the band's height, or less to fit its width; more than 1
        crops the stage's black over and under it), its sides cut by "trim" (a share of its
        frame's width off each, the stage's empty black there), drawn in toward the one before it
        by "overlap" (a share of the unit; not on a split stage, each in its own frame), and with
        "phones": false left out on phones, so a phone shows the phone; "fade": true fades its
        sides into the black, for a stage whose light reaches its frame's edges (NBCUniversal's
        floor). Played while on screen (main.js's data-loop), the still with reduced motion.
        Hidden from screen readers: the box round them says what they show, its block's "alt"
        (stage_alt). Returns them, each with whether a phone shows it, and how wide they are side
        by side in units (all of them, and those a phone shows)."""
        out = []
        span = span_phone = span_crop = 0.0
        for n, lp in enumerate(loops):
            rel = media_path(need(lp, "src", where), folder)
            if not exists(rel):
                self.missing_media.add(rel)
                continue
            w, h = media_size(rel) or PLACEHOLDER_SIZES["cover"]
            poster = media_path(lp["poster"], folder) if lp.get("poster") else None
            attrs = [f'src="{url_for(rel)}"', f'width="{w}"', f'height="{h}"', "muted", "loop",
                     "playsinline", 'preload="metadata"', "data-loop"]
            if poster and exists(poster):
                attrs.append(f'poster="{url_for(poster)}"')
            attrs += ['aria-hidden="true"', 'tabindex="-1"']
            tall, trim = float(lp.get("height", 1)), float(lp.get("trim", 0))
            if not 0 <= trim < 0.5:
                raise BuildError(f'{where}: a loop\'s "trim" is a share of its width off each side, under 0.5.')
            ratio = w / h * (1 - 2 * trim)
            style = [f"--h: {tall:g}", f"--ratio: {ratio:.5g}"]
            # "cropTop" and "cropBottom": a share of its frame's height cut off over and under
            # it on a landscape window from 768px, the loop then on the stage's foot (style.css's
            # .is-crop; since 2026-12-13, TypeLab's hero, the user's ask of its iMac: "이 아이맥
            # 화면 크기를 더 키워줘": the empty black over it and most of its stand cut, so the
            # screen fills the band, the stand running on behind the title's bar)
            top, bottom = float(lp.get("cropTop", 0)), float(lp.get("cropBottom", 0))
            if not (0 <= top and 0 <= bottom and top + bottom < 0.8):
                raise BuildError(f'{where}: a loop\'s "cropTop" and "cropBottom" are shares of its height, under 0.8 together.')
            cropped = top + bottom > 0
            ratio_crop = ratio / (1 - top - bottom)
            if cropped:
                # (--crop-lift, the frame's top cut, and --crop-rest, all of it under that cut,
                # in the loop's shown heights: for a stage the loop runs on under, style.css's
                # rising title bar on TypeLab's page)
                style += [f"--ratio-crop: {ratio_crop:.5g}", f"--crop-y: {100 * top / (top + bottom):.4g}%",
                          f"--crop-lift: {top / (1 - top - bottom):.4g}",
                          f"--crop-rest: {(1 - top) / (1 - top - bottom):.4g}"]
            overlap = float(lp.get("overlap", 0)) if n and not split else 0
            if overlap:
                style.append(f"--overlap: {overlap:g}")
            phones = lp.get("phones") is not False
            span += tall * ratio - overlap
            span_crop += tall * ratio_crop - overlap
            if phones:
                span_phone += tall * ratio
            cls = ("stage-loop" + ("" if phones else " is-desktop")
                   + (" is-fade" if lp.get("fade") else "") + (" is-crop" if cropped else ""))
            out.append((f'<video class="{cls}" style="{"; ".join(style)}" {" ".join(attrs)}></video>',
                        phones))
        self.stage_span_crop = span_crop if span_crop != span else 0.0
        return out, span, span_phone

    def stage_block(self, b, p, folder, where):
        """The work on the black stage, mid-page (a "stage" block, since 2026-12-10, with
        PROJECT_COVER): its "loops" (stage_loops) on a black band from edge to edge, as tall as
        the window, and a line or two under them, "heading" and "body", in the paper's color."""
        if not b.get("loops"):
            raise BuildError(f'{where}: a "stage" block needs a list of "loops".')
        words = self.beat_words(b)
        return (f'<figure class="media stage-band {self.stage_room(b)}">{self.stage(b, folder, where)}'
                + (f'<figcaption class="caption beat-words">{words}</figcaption>' if words else "")
                + "</figure>")

    @staticmethod
    def stage_room(b):
        """The band a stage's loops lie on: black ("is-dark"), as the black room they were made
        in, or, with "room": "day", the day room's warm white ("is-day"; since 2026-12-11, the
        user's ask: the site read dark and gloomy; tools/tile-stage's day room)."""
        return "is-day" if b.get("room") == "day" else "is-dark"

    def stage_alt(self, b, where):
        """What a stage's loops show, for screen readers, as an image's alt: its "alt"."""
        if not b.get("alt"):
            self.warnings.append(f'{where}: a stage has no "alt".')
            return ""
        return f' role="img" aria-label="{esc(b["alt"])}"'

    @staticmethod
    def beat_words(b):
        """A beat's line or two (PROJECT_COVER): its "heading", then its "body", each paragraph
        on its own, as a caption beside a picture."""
        body = b.get("body") or []
        if isinstance(body, str):
            body = [body]
        head = f'<span class="beat-heading">{inline(b["heading"])}</span>' if b.get("heading") else ""
        return head + "".join(f'<span class="beat-body">{inline(t)}</span>' for t in body)

    def section_title(self, b):
        """A block's "section", its name as a title over it, on a page opening on its work (since
        2026-12-12, the user's ask, of TypeLab's six parts and its chart: "이런 설명 섹션들에 제목이
        있어야 유저 입장에서 더 알아보기 쉬울거같아"): in the display style at the title's size,
        at the head of its sheet, the block's own words under it. "" elsewhere or without one."""
        if not (self.cover_page and b.get("section")):
            return ""
        return f'<h2 class="section-title">{inline(b["section"])}</h2>'

    def row_block(self, b, p, folder, where):
        """A section told as one row (a "row" block, since 2026-11-26, the user's ask: a recruiter
        won't read a page through, and nothing explained the work part by part): its number and
        "label" in the label style (01 THE PROBLEM), its point in a line in the title style
        ("heading"), a few sentences ("body"), numbered "notes" (matching the numbered pins in
        its image, when it has them), and its "image" (or two side by side, "images"; "caption"
        under them; "print": true prints them in grays into the paper, as a grid's are). From 768px
        in Work's columns: the words in the first, the image across the
        other two, out to the window's edge; with no image, the body across those two. On phones
        the words over the image. It opens on a line across the window, as a section does."""
        label, heading = b.get("label"), b.get("heading")
        if not (label or heading):
            raise BuildError(f'{where}: a "row" block needs a "label" or a "heading".')
        if self.cover_page and heading:
            # on a page opening on its work (PROJECT_COVER) a row says its point once, its
            # heading, with no label or number over it
            label = None
        no = ""
        if self.sheet:
            self.section_no += 1
            no = f'<span class="section-no" aria-hidden="true">{self.section_no:02d}</span>'
        parts = []
        if label:
            parts.append(f'<span class="row-label">{no}<span>{inline(label)}</span></span>')
        if label and heading:
            parts.append('<span class="visually-hidden">: </span>')
        if heading:
            parts.append(f'<span class="row-title">{inline(heading)}</span>')
        body = b.get("body") or []
        if isinstance(body, str):
            body = [body]
        text = "".join(f"<p>{inline(t)}</p>" for t in body)
        notes = "".join(f"<li>{inline(n)}</li>" for n in b.get("notes") or [])
        if notes:
            text += f'<ol class="row-notes">{notes}</ol>'
        aside = b.get("aside")
        if aside:
            # a small picture under the words, its short name over it (since 2026-12-01: TypeLab's
            # own font on this site, beside the editor that made it, the user's ask to see it at once)
            name = (f'<span class="row-image-label">{inline(aside["label"])}</span>'
                    if aside.get("label") else "")
            text += (f'<figure class="row-aside">{name}'
                     + self.img(media_path(need(aside, "src", where), folder), aside.get("alt"),
                                "wide", p["title"], "lazy", sizes=ROW_PAIR_SIZES)
                     + "</figure>")
        section = self.section_title(b)
        tag = "h3" if section else "h2"  # under its section's title, a step down
        out = [f'<{tag} class="row-heading">{"".join(parts)}</{tag}>']
        if text:
            out.append(f'<div class="row-body text-body">{text}</div>')
        if self.cover_page:  # the words together, beside the picture's foot (style.css)
            out = [f'<div class="row-text">{section}{"".join(out)}</div>']
        images = b.get("images") or ([b["image"]] if b.get("image") else [])
        if images:
            sizes = ROW_SIZES if len(images) == 1 else ROW_PAIR_SIZES
            if self.cover_page and len(images) == 1:
                sizes = WIDE_SIZES if b.get("size") in ("full", "wide") else COVER_ROW_SIZES
            def one(i):
                if i.get("src", "").endswith(".mp4"):
                    # a short silent loop in place of a picture, played while on screen (main.js's
                    # data-loop) over its still ("poster"); since 2026-12-04, TypeLab's usability
                    # test: its Work tile's iMac and the same drag on a phone
                    return self.video({**i, "loop": True}, folder, p["title"], "lazy", where)
                return self.img(media_path(need(i, "src", where), folder), i.get("alt"),
                                "wide", p["title"], "lazy", sizes=sizes)
            imgs = "".join(one(i) for i in images)
            box, style = "row-images", ""
            if any(i.get("frame") for i in images):
                # each shown in a frame of its own shape, [w, h], all at one height, so a column is as
                # wide as its frame asks; "fit" "cover" (cut to the frame, round "focus") or
                # "contain" (whole, smaller, on black: they are the black stage's loops). Since
                # 2026-12-04, TypeLab's usability test, the user's ask: the iMac wider than the
                # phone, the phone smaller ("모니터가 모바일보다 크니, 왼쪽 이미지를 더 넓게,
                # 오른쪽이미지를 더 작게")
                parts, ratios = [], []
                for i, html in zip(images, re.findall(r"<(?:video|img) .*?>(?:</video>)?", imgs)):
                    fw, fh = need(i, "frame", where)
                    if i.get("fit", "cover") not in ("cover", "contain"):
                        raise BuildError(f'{where}: an image\'s "fit" is "cover" or "contain".')
                    ratios.append(fw / fh)
                    css = (f"aspect-ratio: {fw} / {fh}; object-fit: {i.get('fit', 'cover')}; "
                           f"object-position: {i.get('focus', '50% 50%')}")
                    parts.append(re.sub(r"^<(video|img) ", lambda m: f'<{m[1]} style="{css}" ', html))
                imgs = "".join(parts)
                box += " is-frames"
                style = f' style="--cols: {" ".join(f"{r:.4f}fr" for r in ratios)}"'
            if any(i.get("label") for i in images):
                # each image under a short name of its own, as a before and after: "Early draft",
                # "Final" (since 2026-12-01, TypeLab's usability test, the user's ask to read at once)
                imgs = "".join(
                    f'<div class="row-image"><span class="row-image-label">{inline(i.get("label") or "")}</span>'
                    + self.img(media_path(need(i, "src", where), folder), i.get("alt"), "wide",
                               p["title"], "lazy", sizes=sizes) + "</div>"
                    for i in images)
            cls = "row-media is-pair" if len(images) > 1 else "row-media"
            if b.get("print"):  # screenshots or pages, printed in grays into the paper
                cls += " is-print"
            cap = (f'<figcaption class="caption">{inline(b["caption"])}</figcaption>'
                   if b.get("caption") else "")
            out.append(f'<figure class="{cls}"><div class="{box}"{style}>{imgs}</div>{cap}</figure>')
        elif b.get("chart"):
            out.append(self.row_chart(b["chart"], where))
        sketch = b.get("sketch")
        if sketch:
            # pencil marks over the row's pictures, drawn by assets/js/sketch.js from where they are (since
            # 2026-12-01: a loop on each and an arrow between, TypeLab's own font on this site): "from" and
            # "to", each {"on": "image" or "aside", "box": [x0, y0, x1, y1] in percent of that picture}; both
            # may be on the one picture (since 2026-12-04, TypeLab's other screens: the control, then what it
            # changes), with the row's "bend" and an end's "round" (sketch.js says how)
            for end in ("from", "to"):
                e = sketch.get(end) or {}
                if e.get("on") not in ("image", "aside") or len(e.get("box") or []) != 4:
                    raise BuildError(f'{where}: a "sketch" needs "{end}": {{"on": "image" or "aside", '
                                     '"box": [x0, y0, x1, y1]}.')
            js = file_version("assets/js/sketch.js")
            out.append(f'<script src="/assets/js/sketch.js?v={js}" defer></script>')
            return (f"<div class=\"{self.row_classes(b, where)}\" data-sketch='{esc(json.dumps(sketch))}'>"
                    f'{"".join(out)}</div>')
        return f'<div class="{self.row_classes(b, where)}">{"".join(out)}</div>'

    def row_classes(self, b, where):
        """A row's classes. On a page opening on its work (PROJECT_COVER, style.css): its picture's
        "side", "right" (the default, the words at the left) or "left"; its "size", "full" (the
        picture from edge to edge, the words under it) or "wide" (inside the page's margins,
        the words under it); "feature": true, its heading in the
        display style, for the one point a page leans on; and its "band" (beat)."""
        if not self.cover_page:
            return "row"
        side = b.get("side", "right")
        if side not in self.BEAT_SIDES:
            raise BuildError(f'{where}: a row\'s "side" should be "left" or "right".')
        has_media = bool(b.get("image") or b.get("images") or b.get("chart"))
        cls = self.beat("row", {k: v for k, v in b.items() if k != "size"}, where)
        if b.get("size") not in (None, "full", "wide"):
            raise BuildError(f'{where}: a row\'s "size" should be "full" or "wide".')
        cls += f" is-{side}" if has_media else " is-words"
        if b.get("size"):
            cls += f" is-{b['size']}"
        # "words": "top", with a "full" or "wide" picture: its words over it, not under (since
        # 2026-12-11, TypeLab's chart, from the user's Figma layout)
        words = b.get("words")
        if words is not None and (words != "top" or b.get("size") not in ("full", "wide")):
            raise BuildError(f'{where}: a row\'s "words" can only be "top", with "size" "full" or "wide".')
        if words:
            cls += " is-words-top"
        if b.get("feature"):
            cls += " is-feature"
        if b.get("section"):  # its name over it (section_title)
            cls += " has-section"
        return cls

    # Where a dot chart's dots may sit in a cell (their centers, a dot's width in from the walls,
    # under the count), as wide as tall: of twelve cells, about 94 x 220px at 1440 (style.css's
    # .chart, its field 16cqw since 2026-12-13, TypeLab's How I built it lower; 0.21, about 59 x 278px,
    # with the 30cqw field from 2026-12-01), about 20 x 295px on a 390px phone.
    CHART_DOT_FIELDS = {"wide": 0.42, "tall": 0.067}

    @staticmethod
    def chart_dots(n, aspect, seed):
        """n dots scattered over a field `aspect` wide and 1 tall, as a hand sets them out on a
        drawing: none on top of another, evenly enough, not in rows (each a random spot at least
        0.7 of the even spacing from the others, or, once those run out, the best of 30 tries).
        The same each build (seeded): positions as fractions of the field, x then y."""
        import random
        rnd = random.Random(seed)
        far = 0.7 * math.sqrt(aspect / n) if n else 0
        pts = []
        for _ in range(n):
            best, best_d = None, -1.0
            for i in range(430):
                x, y = rnd.random() * aspect, rnd.random()
                d = min((math.hypot(x - px, y - py) for px, py in pts), default=far)
                if d >= far:
                    best = (x, y)
                    break
                if i >= 400 and d > best_d:  # past 400 darts, keep the best of 30 more
                    best, best_d = (x, y), d
            pts.append(best)
        return [(x / aspect, y) for x, y in pts]

    def row_chart(self, c, where):
        """A row's dot chart, in place of its image ("chart", since 2026-12-01: TypeLab's broken
        designs by test round; first a column chart, then, the user's ask with a mid-century
        chart of dots in ruled cells, "이런 감각적인 그래프 비주얼로 내 웹사이트와 어울리게"):
        one dot for each, scattered over a ruled cell a column, so the first round reads as a
        dark field and the last as a dot or two. Drawn in the page, as wide as a row's image, the
        dots and the cells' height in the chart's width (cqw), so it scales as an image does,
        while its words stay the page's 13px: each cell's count in its top corner, as a ruled
        table's, the cells open at the top, standing on the 1px rule, which runs on into an
        arrowhead (time goes on). "values" one a cell (whole numbers: one dot each), "labels" under
        them (1, 2, 3 ... by default), "axis" the arrow's name, "key" what a dot is, "alt" what it
        shows, for screen readers. On phones the cells are taller, each dot set out again for it."""
        values = c.get("values")
        if not (isinstance(values, list) and values
                and all(isinstance(v, int) and v >= 0 for v in values)):
            raise BuildError(f'{where}: a "chart" needs "values", a list of whole numbers.')
        if not c.get("alt"):
            self.warnings.append(f"{where}: a chart has no alt text.")
        labels = c.get("labels") or [str(n) for n in range(1, len(values) + 1)]
        cells = []
        for n, v in enumerate(values, 1):
            wide = self.chart_dots(v, self.CHART_DOT_FIELDS["wide"], f"wide {n} {v}")
            tall = self.chart_dots(v, self.CHART_DOT_FIELDS["tall"], f"tall {n} {v}")
            dots = "".join(f'<i style="--x:{x:.3f};--y:{y:.3f};--tx:{tx:.3f};--ty:{ty:.3f}"></i>'
                           for (x, y), (tx, ty) in zip(wide, tall))
            cells.append(f'<span class="chart-cell"><span class="chart-value">{v}</span>'
                         f'<span class="chart-dots">{dots}</span></span>')
        axis = "".join(f"<span>{esc(str(t))}</span>" for t in labels)
        foot = ""
        if c.get("key") or c.get("axis"):
            key = (f'<span class="chart-key"><i></i>{inline(c["key"])}</span>' if c.get("key") else "<span></span>")
            name = f'<span class="chart-name">{inline(c["axis"])}</span>' if c.get("axis") else ""
            foot = f'<span class="chart-foot" aria-hidden="true">{key}{name}</span>'
        return (f'<figure class="row-media row-chart"><div class="chart" role="img" '
                f'aria-label="{esc(c.get("alt") or "")}" style="--n: {len(values)}">'
                f'<span class="chart-plot" aria-hidden="true">{"".join(cells)}</span>'
                f'<span class="chart-axis" aria-hidden="true">{axis}</span>{foot}</div></figure>')

    def grid_block(self, b, p, folder, where):
        """Images in a grid, each with its own words under it (a "grid" block, since 2026-11-26,
        the user's ask: the work explained part by part): two across from 768px, from the
        window's edge to its edge, a 1px line between them as Work's tiles have; one under
        another on phones. Each item's "title" in the text color, then its "caption" in gray.
        "columns": 3 sets them three across from 768px, inside the page's margins, as many
        small parts of one thing seen at once; "frame": true, the site's 1px line round each
        (since 2026-12-11, TypeLab's six parts in one grid, the user's ask: shorter, a recruiter
        seeing at once what it does)."""
        items = b.get("items") or []
        if not items:
            raise BuildError(f'{where}: a "grid" block needs a list of "items".')
        columns = b.get("columns", 2)
        if columns not in (2, 3):
            raise BuildError(f'{where}: a grid\'s "columns" should be 2 or 3.')
        sizes = GRID3_SIZES if columns == 3 else GRID_SIZES
        cells = []
        for i in items:
            img = self.img(media_path(need(i, "src", where), folder), i.get("alt"), "wide",
                           p["title"], "lazy", sizes=sizes)
            title = (f'<span class="grid-title">{inline(i["title"])}</span> '
                     if i.get("title") else "")
            words = title + inline(i.get("caption") or "")
            cap = f'<figcaption class="caption">{words}</figcaption>' if words else ""
            cells.append(f'<figure class="grid-cell">{img}{cap}</figure>')
        section = self.section_title(b)
        cls = ("media media-grid" + (" is-3" if columns == 3 else "")
               + (" is-framed" if b.get("frame") else "") + (" has-section" if section else ""))
        return f'<div class="{cls}">{section}{"".join(cells)}</div>'

    CELL_GROUNDS = ("dark", "paper")
    CELL_FITS = ("whole", "phone", "screen")

    def cells_block(self, b, folder, where):
        """Short silent loops of the work in use, in a checkerboard of cells (a "cells" block,
        since 2026-12-13, TypeLab's features, after the user's Figma frame of the page: three
        across and two down from edge to edge, black and paper by turns, no words, "이 부분은 각
        feature 를 사용하는 모습을 담은 gif 로 해줘"). Each item: its "src" (an .mp4) and
        "poster", or a still (a .jpg, .png, .webp or .avif "src", no poster); its "ground", "dark" (black) or "paper" (the app's own paper, so a piece of the
        editor has no edge on it); its "fit", "whole" (the app's whole window, made in the cells'
        own shape, filling the cell: since 2026-12-13, the user's ask, "이 화면들 화면이 잘려보이지
        않게, 가로 세로로. 그리고 위 아래 부분을 여백으로 두지 말것"), "phone" (a phone on the
        black stage, filling the cell's height, the stage's black running on into the cell's) or
        "screen" (a piece of a screen across the cell, "scale" times its width, more than 1
        running off both sides, as first laid out from the Figma frame; unused since then); and
        its "alt", what it shows (the cell says it, as an
        image; the loop itself is hidden from screen readers); and its "name", if any (since
        2026-12-13, the user's ask, with Work's bars: "이런식으로 이 여백사이에도 라인 두개와 제목을
        넣어줘"): under each cell a bar as Work's tiles have, its number, "01", at the left and the
        name at the right, between two lines. The bars of a row come after its cells, so from
        768px they make a row of their own under them; on phones each follows its cell (--o, the
        order). Played while on screen (main.js's data-loop), the poster with reduced motion.
        style.css's .media-cells."""
        items = b.get("items") or []
        if not items:
            raise BuildError(f'{where}: a "cells" block needs a list of "items".')
        cells, bars, named = [], [], any(i.get("name") for i in items)
        for i in items:
            ground, fit = i.get("ground", "paper"), i.get("fit", "screen")
            if ground not in self.CELL_GROUNDS:
                raise BuildError(f'{where}: a cell\'s "ground" should be "dark" or "paper".')
            if fit not in self.CELL_FITS:
                raise BuildError(f'{where}: a cell\'s "fit" should be "whole", "phone" or "screen".')
            rel = media_path(need(i, "src", where), folder)
            if not exists(rel):
                self.missing_media.add(rel)
                continue
            w, h = media_size(rel) or PLACEHOLDER_SIZES["wide"]
            if not i.get("alt"):
                self.warnings.append(f'{where}: a cell has no "alt".')
            label = f' role="img" aria-label="{esc(i["alt"])}"' if i.get("alt") else ""
            scale = float(i.get("scale", 1))
            k = len(cells)
            props = ([f"--scale: {scale:g}"] if fit == "screen" and scale != 1 else []) + \
                ([f"--o: {2 * k}"] if named else [])
            style = f' style="{"; ".join(props)}"' if props else ""
            if rel.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".avif")):
                # a still in place of a loop (since 2026-12-13, TypeLab's, the user's ask of its style, effects
                # and library cells: "이 세 이미지는 에니메이션 없애줘")
                media = (f'<img src="{url_for(rel)}" width="{w}" height="{h}" alt="" aria-hidden="true" '
                         'loading="lazy" decoding="async">')
            else:
                attrs = [f'src="{url_for(rel)}"', f'width="{w}"', f'height="{h}"', "muted", "loop",
                         "playsinline", 'preload="metadata"', "data-loop"]
                poster = media_path(i["poster"], folder) if i.get("poster") else None
                if poster and exists(poster):
                    attrs.append(f'poster="{url_for(poster)}"')
                attrs += ['aria-hidden="true"', 'tabindex="-1"']
                media = f'<video {" ".join(attrs)}></video>'
            cells.append(f'<div class="cell is-{ground} is-{fit}"{label}{style}>{media}</div>')
            if named:
                # (no number since 2026-12-13, the user's ask: "이 넘버링 숫자들은 빼줘"; "01" at
                # the left and the name at the right until then)
                bars.append(f'<p class="cell-bar" style="--o: {2 * k + 1}">'
                            f'<span class="cell-name">{inline(i.get("name") or "")}</span></p>')
        if named:  # a row's cells, then its bars, three across
            cells = [x for r in range(0, len(cells), 3) for x in cells[r:r + 3] + bars[r:r + 3]]
        cls = " has-bars" if named else ""
        # "ratio": the cells' shape, "35 / 33" (since 2026-12-13, Clack's three steps in the
        # browser, the shape of their pictures); TypeLab's window's, 780 / 1258, by default
        ratio = b.get("ratio")
        if ratio is not None and not re.fullmatch(r"\d+(\.\d+)? / \d+(\.\d+)?", str(ratio)):
            raise BuildError(f'{where}: a "cells" block\'s "ratio" should be like "35 / 33".')
        style = f' style="--cell-ratio: {ratio}"' if ratio else ""
        return f'<div class="media media-cells{cls}"{style}>{"".join(cells)}</div>'

    def picks_block(self, b, folder, where):
        """A few pictures whole, each at its own shape, in rows from the window's edge to its
        edge (a "picks" block, since 2026-12-14, NBCUniversal's six slides, the user's asks:
        "이미지가 잘리지 않는 것이 더 나으면 잘리지 않게, 이미지간 구분이 확실히 되게"; then, two
        across, "넘 크게 보니까 목업 퀄리티가 떨어져 보이는 게 있어"; then six of their own picking,
        one a long band that a 16:9 cell would have cut or set between black bars). Its
        "items", each a "src", "alt" and "name", "across" to a row (3 by default): a row's
        pictures one height and as wide as their shapes make them, together the row's width, the
        page's white a gutter wide between them (a 1px line goes unseen between two dark
        pictures); under each its "name" in a bar, as under Work's tiles, the bars of a row as
        tall as the tallest. On phones one under another, each whole across the window."""
        items = b.get("items") or []
        if not items:
            raise BuildError(f'{where}: a "picks" block needs a list of "items".')
        across = int(b.get("across", 3))
        figures = []
        for i in items:
            rel = media_path(need(i, "src", where), folder)
            if not exists(rel):
                self.missing_media.add(rel)
                continue
            w, h = media_size(rel) or PLACEHOLDER_SIZES["wide"]
            if not i.get("alt"):
                self.warnings.append(f'{where}: a pick has no "alt".')
            figures.append(
                f'<figure class="pick" style="--r: {w / h:.4f}">'
                f'<img src="{url_for(rel)}" width="{w}" height="{h}" alt="{esc(i.get("alt") or "")}" '
                'loading="lazy" decoding="async">'
                f'<figcaption class="cell-bar"><span class="cell-name">{inline(need(i, "name", where))}'
                '</span></figcaption></figure>')
        rows = "".join(f'<div class="picks-row">{"".join(figures[r:r + across])}</div>'
                       for r in range(0, len(figures), across))
        return f'<div class="media media-picks">{rows}</div>'

    def chapters_block(self, b, p, folder, where):
        """A deck in chapters (a "chapters" block, since 2026-11-29, the user's ask for
        NBCUniversal: its trend reports' covers, Beauty, Food, Living, Fashion, and Events,
        standing for the work, and the deck's pages after each cover with it). Since 2026-12-14
        a list (the user's pick, C, of three drafts asked for as "좀 더 웹과 어울리면서 효율적인
        UI": until then each chapter was a strip of its slides, two and a half across, moved on
        by arrows, so most of the deck sat behind clicks and read as a PDF): under a bar, "All
        pages" and the counts at the right, a row for each chapter between 1px lines, its
        "cover" small, its number, "name" and "subtitle", how many "pages" and "research", and
        "View +"; a click opens the row in place (a <details>, so it opens without JavaScript
        too) onto its own pages, three across from 768px, 16:9, 1px lines between them, and,
        when it has "research", a bar under them that shows those too. A page opens large in
        the lightbox, whose arrows step through what shows of its chapter. On a locked page a
        chapter's images are only opened once its row is (lock.js)."""
        items = b.get("items") or []
        if not items:
            raise BuildError(f'{where}: a "chapters" block needs a list of "items".')

        def tiles(pages, name, research=False):
            out = []
            for i, pg in enumerate(pages, 1):
                img = self.img(media_path(need(pg, "src", where), folder), pg.get("alt"), "wide",
                               p["title"], "lazy", sizes=CHAPTER_SIZES)
                out.append(
                    '<li><button class="deck-open" type="button" data-item '
                    f'aria-haspopup="dialog">{img}</button>'
                    f'<span hidden data-lightbox-name>{inline(name)}</span>'
                    f'<span hidden data-lightbox-meta>{"Research · " if research else ""}'
                    f'{i:02d} / {len(pages):02d}</span></li>')
            return f'<ul class="deck-grid">{"".join(out)}</ul>'

        rows, own_all, research_all = [], 0, 0
        for no, c in enumerate(items, 1):
            name = need(c, "name", where)
            pages = c.get("pages") or []
            if not pages:
                raise BuildError(f'{where}: the chapter "{name}" needs a list of "pages".')
            research = c.get("research") or []
            own_all, research_all = own_all + len(pages), research_all + len(research)
            count = f"{len(pages)} pages" + (f" · {len(research)} research" if research else "")
            # the cover's words are in its image (BEAUTY ...), and the row says the name
            cover = self.img(media_path(need(c, "cover", where), folder), "", "wide",
                             p["title"], "lazy", sizes="12rem")
            more = (f'<details class="deck-research"><summary><span>Research'
                    f'<span class="deck-count"> {len(research)} pages</span></span>'
                    '<span class="deck-go"><span class="is-view">Show +</span>'
                    '<span class="is-close">Hide −</span></span></summary>'
                    f'{tiles(research, name, True)}</details>' if research else "")
            rows.append(
                f'<li class="deck-chapter"><details class="deck-row"><summary>'
                f'<span class="deck-cover">{cover}</span>'
                f'<span class="deck-no">{no:02d}</span>'
                f'<span class="deck-name">{inline(name)}</span>'
                f'<span class="deck-sub">{inline(c.get("subtitle") or "")}</span>'
                f'<span class="deck-count">{count}</span>'
                '<span class="deck-go"><span class="is-view">View +</span>'
                '<span class="is-close">Close −</span></span></summary>'
                f'{tiles(pages, name)}{more}</details></li>')
        total = f"{own_all} pages" + (f" · {research_all} research" if research_all else "")
        return (f'<section class="deck" aria-labelledby="deck-heading">'
                f'<p class="deck-head"><span id="deck-heading">{inline(b.get("title") or "All pages")}'
                f'</span><span class="deck-count">{total}</span></p>'
                f'<ol class="deck-list">{"".join(rows)}</ol></section>')

    def prototype(self, b, where):
        """A working prototype: a folder in assets/prototypes/ with its own index.html, shown in
        a phone-sized frame on a gray stage (the page scales itself to the frame), and a link
        to open it alone, which fills the screen on a phone. Added 2026-11-08 for Light Life.
        "lamp": a page of the same folder, the product the prototype runs, shown beside it (since
        2026-12-11, Light Life's lamp; the user's ask: the product on the left in the day going
        by, the app on the right, both changing together as the app is set and used, so they
        read as one product): the two frames side by side, a line of the paper between, as
        TypeLab's split first screen ("lampTitle" says what the product's frame shows); the app
        opened with ?demo, so it plays a day by itself, over and over, not to be touched (the
        user's ask of 2026-12-11: the day changing as an animation rather than a thing to use),
        and tells the product's page what it shows, and &stage, the phone on a black stage as
        TypeLab's (app.js). Neither frame takes a touch or the keyboard; the link under them
        opens the app alone, to use, unless "open" is false (since 2026-12-14, Light Life's, the
        user's ask: "모바일을 굳이 사용해보게 할 필요 없어"), when the bar has its words only."""
        folder = need(b, "src", where).strip("/")
        if not exists(f"{folder}/index.html"):
            raise BuildError(f'{where}: a "prototype" block needs {folder}/index.html.')
        url = url_for(folder) + "/"
        title = esc(b.get("title") or "Prototype")
        lamp = b.get("lamp")
        if lamp:
            if not exists(f"{folder}/{lamp}"):
                raise BuildError(f'{where}: "lamp" names {folder}/{lamp}, which isn\'t there.')
            what = esc(b.get("lampTitle") or "The product, as the prototype beside it sets it")
            frames = (f'<div class="prototype is-pair">'
                      f'<div class="prototype-cell is-product"><iframe src="{url}{esc(lamp)}" '
                      f'title="{what}" loading="lazy" tabindex="-1"></iframe></div>'
                      f'<div class="prototype-cell"><iframe src="{url}?demo&amp;stage" title="{title}" '
                      'loading="lazy" tabindex="-1"></iframe></div></div>')
        else:
            frames = (f'<div class="prototype"><iframe src="{url}" title="{title}" loading="lazy">'
                      '</iframe></div>')
        open_link = (f'<a class="text-link" href="{url}" target="_blank" '
                     'rel="noopener">Open in a new <span class="link-end">tab</span>'
                     '<span class="visually-hidden"> (opens in a new tab)</span></a>'
                     if b.get("open", True) is not False else "")
        if self.cover_page and b.get("bar"):
            # a bar under the two as the demo video's, its words at the left and the link at the
            # right (since 2026-12-13, every page laid out as TypeLab's: Light Life's lamp and app)
            return (frames + f'<p class="media-bar"><span>{inline(b["bar"])}</span>'
                    f'{open_link}</p>')
        return frames + (f'<p class="prototype-open">{open_link}</p>' if open_link else "")

    def play_block(self, b, where):
        """The work itself, to play on the page (a "play" block, since 2026-12-11, Clack's: the
        user's ask to redesign its page, the toy being a thing to touch, not to look at): its
        "src", a folder in assets/prototypes/ with its own index.html (Clack's own page, as its
        browser extension carries it: tools/clack/make.py embed), in a frame over the last three
        quarters, 16:10, the site's 1px line round it; beside it in the first quarter its
        "heading" and "body", then its "materials", a button each ("id", "name"; numbered 01,
        02 ... in their order) that turns the frame to that material (main.js, through the page's
        own __clack, the frame being of this site); the one showing in the ink. "start": the
        material it opens on. "open": a link to play it alone ("url", "label"), under the list.
        On phones the words, then the frame from margin to margin, a little taller than wide,
        the buttons under it."""
        folder = need(b, "src", where).strip("/")
        if not exists(f"{folder}/index.html"):
            raise BuildError(f'{where}: a "play" block needs {folder}/index.html.')
        url = url_for(folder) + "/"
        title = esc(b.get("title") or "Play it")
        mats = b.get("materials") or []
        ids = [need(m, "id", where) for m in mats]
        start = b.get("start") or (ids[0] if ids else "")
        if start and ids and start not in ids:
            raise BuildError(f'{where}: "start" should be one of the "materials" ids.')
        buttons = "".join(
            f'<button class="play-pick" type="button" data-sound="{esc(m["id"])}" '
            f'aria-pressed="{"true" if m["id"] == start else "false"}">'
            f'<span class="play-no">{n:02d}</span>{inline(need(m, "name", where))}</button>'
            for n, m in enumerate(mats, 1))
        pick = f'<span class="play-picks" aria-label="Materials">{buttons}</span>' if buttons else ""
        lk = b.get("open") or {}
        open_link = (link(esc(lk["url"]), esc(lk.get("label") or "Play it alone"), "play-open")
                     if lk.get("url") else "")
        words = self.beat_words(b)
        frame = (f'<div class="play"><iframe src="{url}" title="{title}" loading="lazy" '
                 f'data-start="{esc(start)}" allow="autoplay"></iframe></div>')
        if self.cover_page and b.get("bar"):
            # from the window's edge to its edge with a bar under it, as TypeLab's demo video
            # (since 2026-12-13, every page laid out as TypeLab's: Clack's, to play), what to
            # do at the bar's left and its "open" link at the right
            return (f'<figure class="media play-band is-bar" data-play>{frame}'
                    f'<p class="media-bar"><span>{inline(b["bar"])}</span>{pick}{open_link}</p>'
                    '</figure>')
        cap = (f'<figcaption class="caption beat-words play-words">{words}{pick}{open_link}</figcaption>'
               if words or pick or open_link else "")
        return f'<figure class="media play-band is-inset" data-play>{frame}{cap}</figure>'

    SET_SIZES = {"inset": 75, "wide": 100, "full": 100}

    def set_block(self, b, p, folder, where):
        """A few pictures in one row, each named under it (a "set" block, since 2026-12-11,
        Clack's: three of its materials close, each after the print it's drawn from; one material
        through its looks, oldest first): its "items", each a "src" (an image, or an .mp4 played
        on repeat while on screen over its "poster"), "label" and "alt", side by side at one size
        ("ratio", "1 / 1" or "2 / 3", cut to it); "size" as a picture's ("inset" over the last
        three quarters, its words beside it in the first; "wide" margin to margin, its words
        under it). On phones "phone" across (2 by default), the words under them. An item with a
        "body" is a step (Clack's three, in the browser): its "label" a title in the ink, its
        "body" under it in the text's 16px."""
        items = b.get("items")
        if not isinstance(items, list) or not items:
            raise BuildError(f'{where}: a "set" block needs a list of "items".')
        share = self.SET_SIZES.get(b.get("size") or "full", 100) / len(items)
        sizes = f"(min-width: 768px) {share:.0f}vw, {100 // int(b.get('phone', 2))}vw"
        cells = []
        for i in items:
            rel = media_path(need(i, "src", where), folder)
            if rel.endswith(".mp4") and exists(rel):
                w, h = media_size(rel) or PLACEHOLDER_SIZES["cover"]
                poster = media_path(i["poster"], folder) if i.get("poster") else None
                attrs = [f'src="{url_for(rel)}"', f'width="{w}"', f'height="{h}"', "muted", "loop",
                         "playsinline", 'preload="metadata"', "data-loop",
                         f'aria-label="{esc(i.get("alt") or "")}"']
                if poster and exists(poster):
                    attrs.append(f'poster="{url_for(poster)}"')
                media = f"<video {' '.join(attrs)}></video>"
            else:
                media = self.img(rel, i.get("alt"), "pair", p["title"], "lazy", sizes=sizes)
            if i.get("body"):  # a step: its "label" a title in the ink, its "body" under it
                label = (f'<span class="set-title">{inline(need(i, "label", where))}</span>'
                         f'<span class="set-text">{inline(i["body"])}</span>')
            else:
                label = f'<span class="set-label">{inline(i["label"])}</span>' if i.get("label") else ""
            cells.append(f'<div class="set-item">{media}{label}</div>')
        style = [f"--n: {len(items)}", f"--n-phone: {int(b.get('phone', 2))}"]
        if b.get("ratio"):
            style.append(f"--ratio: {esc(str(b['ratio']))}")
        inner = f'<div class="set" style="{"; ".join(style)}">{"".join(cells)}</div>'
        return self.beat_figure(self.beat("media-set", b, where), inner, b)

    def chapter_block(self, b, where):
        """A part of the page's story, to read (a "chapter" block, since 2026-12-11, Clack's: the
        user's ask, its page about why it was made, what was in the way, what each part does and
        what it means to do, "무조건 정돈되고 깔끔하게. 단조로워도 돼"): its "label" small in the
        gray in the first quarter (what the part answers: Why, The idea ...), its "heading" in the
        display style beside it, its "body" under the heading in the text's 16px, and "points",
        each a "title" and a "body", two to a row (three, if there are three). Every part is laid
        out the same, its words and the picture after it on one edge, the second quarter's. (Its
        HTML class is "part": "chapter" is the deck's, chapters_block, and main.js's.)"""
        body = b.get("body") or []
        if isinstance(body, str):
            body = [body]
        label = f'<p class="part-label">{inline(b["label"])}</p>' if b.get("label") else ""
        head = f'<h2 class="part-heading">{inline(b["heading"])}</h2>' if b.get("heading") else ""
        paras = "".join(f"<p>{inline(t)}</p>" for t in body)
        text = f'<div class="part-body">{paras}</div>' if paras else ""
        pts = "".join(f'<div><dt>{inline(need(pt, "title", where))}</dt>'
                      f'<dd>{inline(need(pt, "body", where))}</dd></div>'
                      for pt in b.get("points") or [])
        n = len(b.get("points") or [])
        points = (f'<dl class="part-points" style="--cols: {3 if n == 3 else 2}">{pts}</dl>'
                  if pts else "")
        return f'<section class="part">{label}{head}{text}{points}</section>'

    def names_block(self, b, where):
        """Names said large, one after another, some struck out (a "names" block, since
        2026-12-11, Clack's: every material it had, in the order each was first made, the ten it
        kept in the ink and the seventeen it cut struck out in the gray, so how much was cut reads
        at a glance): "names" in order, "cut" those struck out, "body" a line under them."""
        names = b.get("names")
        if not isinstance(names, list) or not names:
            raise BuildError(f'{where}: a "names" block needs a list of "names".')
        cut = set(b.get("cut") or [])
        missing = cut - set(names)
        if missing:
            raise BuildError(f'{where}: "cut" names {", ".join(sorted(missing))}, not in "names".')
        sep = '<span class="sep" aria-hidden="true">,</span>'
        spans = " ".join(
            (f'<s class="name is-cut">{inline(n)}<span class="visually-hidden"> (cut)</span></s>'
             if n in cut else f'<span class="name">{inline(n)}</span>')
            + (sep if k < len(names) - 1 else "")
            for k, n in enumerate(names))
        body = b.get("body") or []
        if isinstance(body, str):
            body = [body]
        words = "".join(f'<span class="beat-body">{inline(t)}</span>' for t in body)
        return (f'<div class="project-names"><p class="names-list">{spans}</p>'
                + (f'<p class="caption beat-words names-caption">{words}</p>' if words else "")
                + "</div>")

    def notes_block(self, b, where):
        """A few short notes at the page's end, each a label and its words (a "notes" block, since
        2026-12-13, TypeLab's Challenge and Process, the user's ask with a screenshot of
        gougoucore.com/4/: "이 예시처럼 마지막에 챌린지, 프로세스를 간단하게 작성해줘"): "items", each
        a "label" (a heading, small, in the gray, in the first quarter) and its "body" (a line or
        a list of them, in the text's size, in the next two quarters). style.css's .project-notes."""
        items = b.get("items")
        if not isinstance(items, list) or not items:
            raise BuildError(f'{where}: a "notes" block needs a list of "items".')
        notes = []
        for item in items:
            body = need(item, "body", where)
            if isinstance(body, str):
                body = [body]
            paras = "".join(f"<p>{inline(t)}</p>" for t in body)
            notes.append(f'<div class="note"><h2 class="note-label">{inline(need(item, "label", where))}</h2>'
                         f'<div class="note-body">{paras}</div></div>')
        return f'<div class="project-notes">{"".join(notes)}</div>'

    def impact_block(self, b, where):
        """Large numbers that count up on screen. Only real numbers are shown: an item whose
        value isn't a plain number (empty, [PLACEHOLDER], "TBD") is left out, and so is the
        whole block when nothing is left."""
        items = []
        for item in b.get("items") or []:
            raw = str(item.get("value", "")).replace(",", "").strip()
            if not NUMBER_RE.match(raw):
                self.warnings.append(f'{where}: impact value "{item.get("value", "")}" is not a '
                                     "number yet, so it is left out.")
                continue
            decimals = len(raw.partition(".")[2])
            prefix, suffix = str(item.get("prefix", "")), str(item.get("suffix", ""))
            shown = esc(f"{prefix}{float(raw):,.{decimals}f}{suffix}")
            items.append(
                '<div class="impact-item">'
                f'<dt class="impact-label">{inline(need(item, "label", where))}</dt>'
                f'<dd class="impact-value"><span class="visually-hidden">{shown}</span>'
                f'<span class="impact-count" aria-hidden="true" data-value="{raw}" '
                f'data-decimals="{decimals}" data-prefix="{esc(prefix)}" data-suffix="{esc(suffix)}">'
                f'{shown}</span></dd></div>')
        return f'<dl class="impact">{"".join(items)}</dl>' if items else ""

    def text_block(self, b):
        body = b.get("body") or []
        if isinstance(body, str):
            body = [body]
        paras = "".join(f"<p>{inline(t)}</p>" for t in body)
        if self.cover_page:
            # on a page opening on its work (PROJECT_COVER): "variant": "line", a line said large
            # on its own, in the display style, as the statement is; else words as a row's
            # without a picture, its heading over its body
            if b.get("variant") == "line":
                return f'<div class="project-line">{paras}</div>'
            if b.get("heading"):
                return self.row_block({**b, "type": "row"}, None, None, "content/projects.json")
            return f'<div class="row is-words"><div class="row-text"><div class="row-body text-body">{paras}</div></div></div>'

        heading = b.get("heading")
        if b.get("variant") == "note":
            h = f'<h3 class="note-heading">{inline(heading)}</h3>' if heading else ""
            return f'<aside class="text-block is-note"><div class="text-body">{h}{paras}</div></aside>'
        h = ""
        if heading and self.sheet and SECTION_CALLOUTS:  # a drawing sheet's detail callout
            self.section_no += 1
            h = (f'<h2 class="section-heading">{self.callout(self.section_no, self.sheet)}'
                 f'<span class="section-name">{inline(heading)}</span></h2>')
        elif heading:  # the title style, numbered on a drawing sheet (SECTION_CALLOUTS)
            no = ""
            if self.sheet:
                self.section_no += 1
                no = f'<span class="section-no" aria-hidden="true">{self.section_no:02d}</span>'
            h = f'<h2 class="section-heading is-title">{no}<span>{inline(heading)}</span></h2>'
        return f'<div class="text-block">{h}<div class="text-body">{paras}</div></div>'

    def sections(self, blocks, p, folder):
        """Group blocks into sections: each text block with a heading starts a new one. On a
        page opening on its work (PROJECT_COVER) no sections: the blocks one after another, each
        spaced as its kind asks (style.css)."""
        if self.cover_page:
            rendered = (self.block(b, p, folder) for b in blocks)
            return "\n".join(f"        {r}" for r in rendered if r)
        groups = []
        for b in blocks:
            # a row and a deck's chapters are each a section of their own
            own = b.get("type") if b.get("type") in ("row", "chapters") else None
            starts = own or (b.get("type") == "text" and b.get("heading")
                             and b.get("variant") != "note")
            rendered = self.block(b, p, folder)
            if not rendered:  # an impact block with no real numbers
                continue
            if starts or not groups:
                groups.append((bool(starts) and own != "chapters", own, []))
            groups[-1][2].append(rendered)
        out = []
        for headed, own, items in groups:
            tag = "section" if headed else "div"
            cls = f"project-section is-{own}" if own else "project-section"
            body = "\n          ".join(items)
            out.append(f'        <{tag} class="{cls}">\n          {body}\n        </{tag}>')
        return "\n".join(out)

    def meta_rows(self, p):
        """Role · Team · Timeline, under the statement and the Visit link: what a recruiter reads
        a project's page for (since 2026-11-09). Empty fields are left out. (Role · Year · Type ·
        Tools · Link until 2026-11-05, then Year · Type · Service · Link; on 2026-11-06 Link moved
        to "Visit …" (see visit_link), then Role · Year · Type, and Type gave way to Category,
        the project's Work filters, until 2026-11-09.)"""
        rows = []
        for label, value in (("Role", p.get("roles")), ("Team", p.get("team")),
                             ("Timeline", p.get("timeline"))):
            if isinstance(value, list):
                value = ", ".join(value)
            if value:
                rows.append((label, inline(value)))
        return "\n".join(f"          <div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in rows)

    # The drawing system (since 2026-11-22; style.css's Drawing system, README's) -------------

    @staticmethod
    def axes(indent, names=None):
        """Axis bubbles over a grid (GRID_AXES): one per column, A, B, C (CSS shows as many as
        the grid has columns), for the eye only. With names (Archive's plan, whose columns mean
        something), one per name, each name beside its bubble, all of them on phones too, and
        there whatever GRID_AXES says: the plan can't be read without them."""
        if names:
            spans = "".join(f'<span>{AXIS_LETTERS[i]}<i class="axes-name">{inline(n)}</i></span>'
                            for i, n in enumerate(names))
            return (f'{indent}<div class="axes is-named" style="--cols: {len(names)}" '
                    f'aria-hidden="true">{spans}</div>\n')
        if not GRID_AXES:
            return ""
        return (f'{indent}<div class="axes" aria-hidden="true">'
                '<span>A</span><span>B</span><span>C</span></div>\n')

    @staticmethod
    def callout(top, bottom):
        """A detail callout: a circle split by a line, top over it, bottom under it, for the eye
        only (the words around it say what it marks)."""
        return (f'<span class="callout" aria-hidden="true"><span>{top}</span>'
                f'<span>{bottom}</span></span>')

    def sheet_meta(self, p):
        """A drawing sheet's title block (SHEET_PROJECTS): Role, Team, and the timeline, what a
        recruiter reads it for, as meta_rows has them. The labels in the label style, the values
        in the text face at the body size, as written (style.css), so the two read apart; Role and
        Team one to a line (sheet_list), the timeline a line of events (timeline). Every cell
        shows, a dash standing in for a missing value, so the block's lines stay whole.
        (2026-11-22 to 2026-11-26 also Scale, like "Object → Screen", and Sheet, the sheet's
        number beside the logo as a stamp, its suns called out DIGITAL, EVERYDAY LIFE, WHERE THEY
        MEET. The user's ask, 2026-11-26, after asking why the block didn't read: Scale and
        Sheet were words a visitor had to decode, and the stamp, the biggest, darkest thing in
        it, drew the eye from the facts. "scale" in content/projects.json is no longer shown.)"""
        cells = (("role", "Role", self.sheet_list(p.get("roles"))),
                 ("team", "Team", self.sheet_list(p.get("team"), people=True)),
                 ("time", "Timeline", self.timeline(p)))
        return "\n".join(f'          <div class="sheet-{c}"><dt>{k}</dt><dd>{v}</dd></div>'
                         for c, k, v in cells)

    @staticmethod
    def sheet_list(value, people=False):
        """A title block's value: a list one to a line, a string as it is, a dash for nothing.
        With people, "Kyuri Park, CDO" shows the name, then the title after its last comma in
        --color-subtle, the comma there for screen readers alone, so a team doesn't run name,
        title, name, title on one line of commas (as it did until 2026-11-26)."""
        if not value:
            return "—"
        if not isinstance(value, list):
            return inline(value)

        def item(v):
            name, comma, title = v.rpartition(", ") if people else ("", "", v)
            if not (comma and name):
                return inline(v)
            return (f'{inline(name)}<span class="visually-hidden">,</span> '
                    f'<span class="sheet-sub">{inline(title)}</span>')
        return '<ul class="sheet-list">' + "".join(f"<li>{item(v)}</li>" for v in value) + "</ul>"

    def timeline(self, p):
        """The timeline as a line of events (since 2026-11-26): a dot at each milestone, oldest
        first, a column each, the year over the line and the note under it, all starting at their
        dots, the line from the first dot to the last; upright in a narrow cell (style.css). A
        note's "what · where" ("Lamp · business competition win, Temple University") shows the
        what, then the where under it, in --color-subtle, from a capital. Fewer than two
        milestones: the timeline's words. (2026-11-22 to 2026-11-26 a dimension line: a slash
        at each mark, spaced by the years between, the notes between the marks and the last one
        ending at its mark; it read as lengths of time, not as events, and its words started on
        both sides of their marks.)"""
        ms = p.get("milestones") or []
        if len(ms) < 2:
            return inline(p.get("timeline") or "—")

        def note(text):
            what, dot, where = text.partition(" · ")
            sub = (f'<span class="sheet-sub">{inline(where[:1].upper() + where[1:])}</span>'
                   if dot else "")
            return f'<span class="timeline-what">{inline(what)}</span>{sub}'
        items = "".join(f'<li><span class="timeline-year">{m["year"]}</span>'
                        f'{note(m.get("note", ""))}</li>' for m in ms)
        return f'<ol class="timeline" style="--events: {len(ms)}">{items}</ol>'

    def logo_parts(self, rel):
        """A logo file as (x, y, width, height) of its viewBox and its shapes, painted as
        read_logo paints them, or None while the file is missing."""
        svg = self.read_logo(rel, "")
        if svg is None:
            return None
        box = tuple(float(v) for v in re.search(r'viewBox="([^"]+)"', svg).group(1).split())
        paint = re.search(r'viewBox="[^"]+" (.*?) aria-hidden', svg).group(1)
        shapes = re.search(r">(.*)</svg>$", svg, re.S).group(1)
        return box, f"<g {paint}>{shapes}</g>"

    @staticmethod
    def logo_key(box, dot=5.0):
        """The logo's two suns called out, as an architect calls out parts of a drawing (since
        2026-11-22, the user's ask: the logo's story): each sun by a leader, a dot at its middle,
        a line out between two rays (25° from upright) and a shoulder under its word, DIGITAL
        over the left sun and EVERYDAY LIFE over the right, and from the place their rays
        cross, straight down, WHERE THEY MEET (Work's sentence: "where digital meets everyday
        life"). In the logo's own units, outside its box: it reaches 80/208 of its height over
        it and 74/208 under it (style.css's .footer-logo.has-key makes room). The words take the
        svg's font size, so the
        page sets it for 12px. Assumes the logo's two suns side by side, each as tall as the
        file."""
        x0, y0, w, h = box
        k = h / 208                     # the logo's units as drawn (208 tall)
        r = h / 2
        lx, rx, mx, cy = x0 + r, x0 + w - r, x0 + w / 2, y0 + r
        shoulder, foot = y0 - 50 * k, y0 + h + 42 * k
        lean = (cy - shoulder) * math.tan(math.radians(25))

        def f(v):
            return f"{v:.1f}"
        lines = (f'<path d="M{f(lx)} {f(cy)}L{f(lx - lean)} {f(shoulder)}H{f(x0)}'
                 f'M{f(rx)} {f(cy)}L{f(rx + lean)} {f(shoulder)}H{f(x0 + w)}'
                 f'M{f(mx)} {f(cy)}V{f(foot)}" fill="none" stroke="currentColor" '
                 'stroke-width="1" vector-effect="non-scaling-stroke"/>')
        dots = "".join(f'<circle cx="{f(x)}" cy="{f(cy)}" r="{f(dot * k)}"/>' for x in (lx, rx, mx))
        words = (f'<text x="{f(x0)}" y="{f(shoulder - 10 * k)}">DIGITAL</text>'
                 f'<text x="{f(x0 + w)}" y="{f(shoulder - 10 * k)}" text-anchor="end">'
                 'EVERYDAY LIFE</text>'
                 f'<text x="{f(mx)}" y="{f(foot + 10 * k)}" dy="0.72em" text-anchor="middle">'
                 'WHERE THEY MEET</text>')
        return f'<g class="logo-key" fill="currentColor">{lines}{dots}{words}</g>'

    # Pages ------------------------------------------------------------------

    def cover(self, p):
        """Path of a project's cover image, and of its hover video if one sits next to it."""
        rel = media_path(p["cover"]["src"], f"assets/images/{p['slug']}")
        stem = os.path.splitext(rel)[0]
        video = next((stem + ext for ext in COVER_VIDEO_EXTS if exists(stem + ext)), None)
        return rel, video

    def card_caption(self, p):
        """'TypeLab' on the left, 'Font design tool · 2026' on the right: on each track card
        (Home's, or Work's slider), and under the middle one. What the project is and when, so a
        recruiter can tell the projects apart without opening them (since 2026-11-09; the
        one-liner was there before, and is now only the page's description for search engines
        and link previews). An item with no page shows its 'Type · Year' (piece_meta); the
        lightbox reads both halves when the card opens it."""
        tag = self.card_tag(p) if "slug" in p else self.piece_meta(p)
        return (f'<span class="card-title" data-lightbox-name>{inline(p["title"])}</span> '
                f'<span class="card-text" data-lightbox-meta>{tag}</span>')

    def card_tag(self, p):
        """'Type · Year', as an item with no page shows in the lightbox (piece_meta). The year
        is the last one in "timeline" ("8 weeks, 2026" gives 2026); what's empty is left out.
        "· 2026" keeps to the type's last word, so on a phone, where it can take two lines, it
        wraps as "FONT DESIGN / TOOL · 2026", never leaving the dot at a line's end."""
        timeline = p.get("timeline") or ""
        if isinstance(timeline, list):
            timeline = " ".join(timeline)
        years = YEAR_RE.findall(PLACEHOLDER_RE.sub("", timeline))
        parts = [inline(p["type"])] if p.get("type") else []
        return "&nbsp;·&nbsp;".join(parts + years[-1:])

    def home_card(self, p, index, total, loading=None):
        """One card on the track: Home's (HOME_TRACK) or Work's slider (WORK_VIEWS). A project's
        card links to its page; an item with no page is a button that opens the lightbox, its
        images waiting in a <template>, as its grid tile does (main.js)."""
        if "slug" in p:
            rel, _ = self.cover(p)
            slot, alt = "cover", p["cover"].get("alt")
        else:
            rel, slot, alt = media_path(self.piece_srcs(p)[0], PIECE_FOLDER), "piece", p.get("alt")
        if exists(rel):
            # Home: all eager, as the stage clips the cards, so lazy ones would only load once
            # on screen. Work's slider passes "lazy", so while the grid shows, the hidden
            # slider loads nothing; track.js makes them eager once it shows.
            img = self.img(rel, alt, slot, p["title"],
                           loading or ("high" if index == 0 else "eager"), sizes=HOME_SIZES)
        else:
            img = ""  # a plain gray card until the cover exists; no label on Home
            self.missing_media.add(rel)
        if "slug" in p:
            tag, attrs, extra = "a", f'href="/work/{p["slug"]}/"', ""
        else:
            tag, attrs = "button", 'type="button" data-item aria-haspopup="dialog"'
            extra = f'            {self.piece_images(p)}\n'
        # Where the card sits before track.js runs: first card in the middle, the rest
        # around it as on a loop (with five: 0, 1, 2, -2, -1).
        offset = index if index <= total / 2 else index - total
        return (f'          <li class="track-item" style="--d: {offset}">\n'
                f'            <{tag} class="track-card" {attrs}>\n'
                f'              <span class="track-media">{img}</span>\n'
                f'              <span class="card-caption">{self.card_caption(p)}</span>\n'
                f'            </{tag}>\n'
                f'{extra}'
                f'          </li>')

    def track(self, items, loading=None):
        """The track's markup (templates/track.html): a card per item, in "order", and under
        the middle card's caption, on phones, a dot for each, the middle one's dark (style.css,
        "Home: project track"). And the count, "01 / 05", the middle card's number first, which
        Home shows in the window's bottom right from 1200px (style.css, "Home, as the user drew
        it"); track.js changes the number as the cards turn."""
        n = len(items)
        cards = "\n".join(self.home_card(p, i, n, loading) for i, p in enumerate(items))
        dots = "".join('<span class="is-current"></span>' if i == 0 else "<span></span>"
                       for i in range(n))
        count = f'<span class="track-count-at">01</span> / {n:02d}'
        return render("track.html", cards=cards, caption=self.card_caption(items[0]), dots=dots,
                      count=count)

    def build_home(self):
        """Home, as the user drew it (2026-11-10): the sentence that says who this is (its h1,
        "lead" in content/site.json's "home"), and the featured projects, in "order", on the
        track, with the middle one's name."""
        lead = need(need(self.site, "home", "content/site.json"), "lead", "content/site.json (home)")
        content = render("home.html", lead=inline(lead), track=self.track(self.featured),
                         track_version=file_version("assets/js/track.js"))
        self.page("index.html", "home", "/", self.site["title"], self.site["description"],
                  content, "page-home", image=self.og_image(), footer=False)

    def tile_image(self, rel, slot, title, loading="lazy", alt=None, sizes=None):
        """A tile's image, or nothing (a plain gray block) until the file exists. On Work the
        tile's caption already names it, so with no alt given the image is decorative (alt="")."""
        if exists(rel):
            return self.img(rel, alt, slot, title, loading, decorative=alt is None, sizes=sizes)
        self.missing_media.add(rel)
        return ""

    @staticmethod
    def tile_details(p):
        """An item's "detail" (TILE_REST): one, or for an item with no page a list, one for each
        of its first images (a wide pair's two halves). Each: "zoom", how much the image grows
        (1 to 6), "at", the point it grows from, as "x% y%" of the tile, and optionally "fit",
        which part of the image the tile shows before it grows (CSS object-position, "50% 50%"
        if not given), and "src", another image to use: a project's, or for an item with no
        page one in its place on the tile (a stage still). None: []."""
        detail = p.get("detail")
        if detail is None:
            return []
        where = f'content/projects.json ({p.get("slug") or p["title"]}): "detail"'
        ds = detail if isinstance(detail, list) else [detail]
        for d in ds:
            if not isinstance(d, dict):
                raise BuildError(f'{where} should be like {{"zoom": 1.5, "at": "50% 40%"}}.')
            zoom = d.get("zoom", 1)
            if isinstance(zoom, bool) or not isinstance(zoom, (int, float)) or not 1 <= zoom <= 6:
                raise BuildError(f'{where}: "zoom" should be a number from 1 to 6, like 1.5.')
            for key in ("at", "fit"):
                if key in d and not TILE_POINT_RE.match(str(d[key])):
                    raise BuildError(f'{where}: "{key}" should be two percentages, like "50% 40%".')
        return ds

    @staticmethod
    def detail_sizes(details, sizes):
        """A tile image's sizes, or None (no smaller copy) when it's grown to a detail: grown,
        the tile shows a part of it at more than the tile's width, so it takes the full file."""
        return None if details and details[0].get("zoom", 1) > 1 else sizes

    @staticmethod
    def with_detail(img, details):
        """A tile's image grown to its detail: --zoom from --at (style.css, Work's tile rule)."""
        if not img or not details:
            return img
        d = details[0]
        style = f'--zoom: {d.get("zoom", 1)}; --at: {d.get("at", "50% 50%")}'
        if d.get("fit"):
            style += f'; --fit: {d["fit"]}'
        return img.replace("<img ", f'<img class="tile-detail" style="{style}" ', 1)

    def tile_motion(self, p, folder):
        """An item's "motion" (TILE_REST): its detail moving, a short silent loop over the still
        detail, played while on screen (main.js), the still alone with reduced motion. "src", the
        file (an .mp4 the tile's shape, or a wide tile's, both halves in one), or nothing."""
        motion = p.get("motion")
        if not motion:
            return ""
        where = f'content/projects.json ({p.get("slug") or p["title"]}): "motion"'
        rel = media_path(need(motion, "src", where), folder)
        if not exists(rel):
            self.missing_media.add(rel)
            return ""
        return (f'<video class="tile-motion" src="{url_for(rel)}" muted loop playsinline '
                'preload="metadata" aria-hidden="true" tabindex="-1"></video>')

    def tile_life(self, p, folder, sizes):
        """An item's "life" image (TILE_REST), over its detail, or nothing. "src", the file, and
        optionally "fit", which part of it the tile shows ("50% 50%" if not given)."""
        life = p.get("life")
        if not life:
            return ""
        where = f'content/projects.json ({p.get("slug") or p["title"]}): "life"'
        rel = media_path(need(life, "src", where), folder)
        if "fit" in life and not TILE_POINT_RE.match(str(life["fit"])):
            raise BuildError(f'{where}: "fit" should be two percentages, like "50% 40%".')
        img = self.tile_image(rel, "cover", p["title"], "lazy", sizes=sizes)
        if not img:
            return ""
        style = f' style="--fit: {life["fit"]}"' if life.get("fit") else ""
        return img.replace("<img ", f'<img class="tile-life"{style} ', 1)

    @staticmethod
    def grade_attr(p):
        """The tiles' grade, lighter (style.css, [data-grade="light"]) for an item with
        "grade": "light" (since 2026-11-28, the user's ask, of Editorial Collection's book:
        "책에 그레인 효과와 어두운 필터를 줄여줘"), none at all ([data-grade="clean"]) for one with
        "grade": "clean" (since 2026-11-28, the user's ask, of TypeLab's screen: "여전히 화면이
        침침하고 그리드가 시야를 방해하는 것으로 보여"), only a fine grain ([data-grade="grain"])
        for one with "grade": "grain" (since 2026-11-30, the user's ask, of Editorial
        Collection's posters: "아주 약간의 그레인을 넣어줘"), or nothing: the grade every tile takes."""
        g = p.get("grade")
        return f' data-grade="{g}"' if g in ("light", "clean", "grain") else ""

    @staticmethod
    def is_lead(p):
        """Whether an item is Work's tile two columns wide (WORK_LEAD, "wide" in projects.json)."""
        return WORK_LEAD and p.get("wide") is True

    @classmethod
    def work_layout(cls, items, cols):
        """Where Work's tiles stand with `cols` across, as the browser places them: each in the
        first cells it fits, so a later tile fills a hole the wide tile left (grid-auto-flow:
        dense on .has-lead in style.css). For each item: its number as seen, row by row, and
        whether it ends a row (no line at its right); and how many empty cells close the last
        row (the grid's ::after)."""
        taken, cells = set(), []
        for p in items:
            span = 2 if cls.is_lead(p) else 1
            cell = 0
            while cell % cols + span > cols or any(c in taken for c in range(cell, cell + span)):
                cell += 1
            taken.update(range(cell, cell + span))
            cells.append((cell, span))
        numbers = [0] * len(items)
        for n, i in enumerate(sorted(range(len(items)), key=lambda i: cells[i][0]), 1):
            numbers[i] = n
        ends = [(cell + span) % cols == 0 for cell, span in cells]
        last_row = max(taken, default=0) // cols * cols
        rest = sum(1 for c in range(last_row, last_row + cols) if c not in taken)
        return numbers, ends, rest

    def work_card(self, p, index, place=None):
        """One item's tile: its image filling the cell, and under it a bar, '001' at the left
        and 'TypeLab' at the right on one line, after gougoucore.com's Work (since 2026-11-25
        evening, the user's ask: its words shown cleanly, as gougoucore's are; so from
        2026-11-13 to 2026-11-24 too). The number is for the eye only: screen readers get the
        title. (2026-11-24 to 2026-11-25: a card of tracing paper ruled as a spec sheet over
        the image's foot, the number and a mark, an arrow for a page or a plus for the
        lightbox, over the title, from the user's moodboard; its title alone from 2026-11-07,
        and a project's one-liner, or an item's type, after it before.) A project's one-liner
        is on Home; an item's type is in the lightbox. main.js
        filters the tiles on data-categories. A
        project's tile links to its page, and if the cover has a video next to it, main.js
        plays it while the tile is hovered. An item with no page opens the lightbox, which shows
        its 'Type · Year' from a hidden span in the tile, and the bar the number of its images
        after its name, as the header's ARCHIVE (17). On a grid with a wide tile (WORK_LEAD),
        `place` is its number and whether it ends a row, from 768px and on phones (work_layout):
        a tile whose number differs between them has both."""
        loading = "eager" if index < 3 else "lazy"
        lead = self.is_lead(p)
        sizes = LEAD_SIZES if lead else WORK_SIZES
        details = self.tile_details(p)
        if "slug" in p:
            folder = f"assets/images/{p['slug']}"
            rel, video = self.cover(p)
            if lead and (p.get("coverWide") or {}).get("src"):
                rel = media_path(p["coverWide"]["src"], folder)
            if details and details[0].get("src"):
                rel = media_path(details[0]["src"], folder)
            img = self.with_detail(self.tile_image(rel, "cover", p["title"], loading,
                                                   sizes=self.detail_sizes(details[:1], sizes)),
                                   details[:1])
            data = f' data-video="{url_for(video)}"' if video else ""
            tag, attrs = "a", f'href="/work/{p["slug"]}/"'
            meta, extra = "", ""
        else:
            folder = PIECE_FOLDER
            rels = [media_path(src, PIECE_FOLDER) for src in self.piece_srcs(p)]
            # a detail's "src": another image in its place on the tile (a stage still, half
            # of one on a wide tile), not one of the item's own; the lightbox keeps those
            for i, d in enumerate(details[:len(rels)]):
                if d.get("src"):
                    rels[i] = media_path(d["src"], PIECE_FOLDER)
            if lead and WIDE_PAIR and len(rels) > 1:
                halves = (self.with_detail(self.tile_image(
                    rel, "piece", p["title"], loading,
                    sizes=self.detail_sizes(details[i:i + 1], WORK_SIZES)), details[i:i + 1])
                          for i, rel in enumerate(rels[:2]))
                img = "".join(f"<span>{half}</span>" for half in halves)
                data = ' data-pair'
            else:
                img = self.with_detail(
                    self.tile_image(rels[0], "piece", p["title"], loading,
                                    sizes=self.detail_sizes(details[:1], sizes)),
                    details[:1])
                data = ""
        data += self.grade_attr(p)
        life = self.tile_life(p, folder, sizes)
        img += self.tile_motion(p, folder) + life
        if life and TILE_REST == "life":
            data += ' data-rest="life"'
        elif not life and p.get("motion") and details and details[0].get("zoom", 1) == 1:
            # its detail is the whole image (a stage still, README's Thumbnail rule), so there is
            # nothing to pull back to: hovered, its loop keeps playing (style.css, data-whole)
            data += ' data-whole'
        if "slug" not in p and p.get("page"):  # its works on a page of their own
            tag, attrs = "a", f'href="{self.page_url(p)}"'
            meta, extra = "", ""
        elif "slug" not in p:
            tag, attrs = "button", 'type="button" data-item aria-haspopup="dialog"'
            meta = f'<span hidden data-lightbox-meta>{self.piece_meta(p)}</span>'
            extra = f'            {self.piece_images(p)}\n'
        number, classes = f"{index + 1:03d}", ["is-lead"] if lead else []
        if place:
            (desktop, phone), ends = place
            if desktop != phone:
                number = (f'<span class="number-desktop">{desktop:03d}</span>'
                          f'<span class="number-phone">{phone:03d}</span>')
            classes += [name for name, end in zip(("row-end-desktop", "row-end-phone"), ends)
                        if end]
        cls = f' class="{" ".join(classes)}"' if classes else ""
        count = ""
        if "slug" not in p and len(self.piece_srcs(p)) > 1:
            n = len(self.piece_srcs(p))
            count = (f'<span class="menu-count" aria-hidden="true">({n})</span>'
                     f'<span class="visually-hidden">, {n} images</span>')
        return (f'          <li{cls} data-categories="{" ".join(p["category"])}">\n'
                f'            <{tag} class="work-card" {attrs}>\n'
                f'              <span class="work-caption">'
                f'<span class="work-number" aria-hidden="true">{number}</span>'
                f'<span class="work-name"><span data-lightbox-name>{inline(p["title"])}</span>'
                f'{count}</span>'
                f'{meta}</span>\n'
                f'              <span class="work-media"{data}>{img}</span>\n'
                f'            </{tag}>\n'
                f'{extra}'
                f'          </li>')

    @staticmethod
    def work_count(n):
        """'05' on screen, ', 5 projects' for screen readers."""
        return (f'<span class="work-count" aria-hidden="true">{n:02d}</span>'
                f'<span class="visually-hidden">, {n} project{"" if n == 1 else "s"}</span>')

    def work_tab(self, name):
        """One filter on Work's toggle, with how many items it shows: an item with two
        categories counts under both, and once under All. "[ All 11 ]", bracketed as
        About's "[ Scroll down ]" was until 2026-11-06 (style.css shows the brackets on the
        filter showing only); screen readers skip them."""
        n = sum(name == "all" or name in p["category"] for p in self.items)
        return (f'      <button class="work-tab" type="button" data-filter="{name}" '
                f'aria-pressed="{str(name == "all").lower()}">'
                f'<span class="work-bracket" aria-hidden="true">[ </span>{name.capitalize()}'
                f'{self.work_count(n)}<span class="work-bracket" aria-hidden="true"> ]</span>'
                f'</button>')

    # Work's two views as icons, 22 x 16, in sharp-cornered blocks as the site's images are: the
    # grid's three columns of tiles in two rows, and the slider's middle card with its
    # neighbors, smaller, at its sides, or over and under it where it runs down (from 1200px;
    # style.css shows the one that fits).
    # Each is its shape, then any lighter part: the slider's neighbors, grayed as the slider's are.
    VIEW_ICONS = {
        "grid": ("M0 0h10v7H0zM12 0h10v7H12zM0 9h10v7H0zM12 9h10v7H12z",),
        "across": ("M4 3h14v10H4z", "M0 5h2v6H0zM20 5h2v6h-2z"),
        "down": ("M5 4h12v8H5z", "M8 0h6v2H8zM8 14h6v2H8z"),
    }

    def work_views(self):
        """The two views (WORK_VIEWS), as icons (VIEW_ICONS; the words '[ GRID ]  SLIDER'
        until later on 2026-11-10), the one showing in the text color. Screen readers get
        each one's name. main.js switches between them and remembers the pick; the script
        after them applies a remembered slider before the page shows, so the grid doesn't
        flash first. Without JavaScript there's no switch, and the grid shows."""
        def icon(name, cls=""):
            shape, *neighbors = self.VIEW_ICONS[name]
            paths = f'<path d="{shape}"/>' + "".join(
                f'<path d="{d}" opacity="0.4"/>' for d in neighbors)
            return (f'<svg{cls} viewBox="0 0 22 16" width="22" height="16" fill="currentColor" '
                    f'aria-hidden="true" focusable="false">{paths}</svg>')

        def button(view, label, icons):
            return (f'      <button class="work-view" type="button" data-view="{view}" '
                    f'aria-pressed="{str(view == "grid").lower()}" aria-label="{label}">'
                    f'{icons}</button>')

        slider = icon("across", ' class="view-icon-across"') + icon("down", ' class="view-icon-down"')

        return ('    <div class="work-views" role="group" aria-label="View">\n'
                f'{button("grid", "Grid", icon("grid"))}\n{button("slider", "Slider", slider)}\n'
                '    </div>\n'
                '    <script>try{if(localStorage.getItem("work-view")==="slider"){'
                'document.documentElement.classList.add("view-slider");'
                'document.querySelectorAll(".work-views [data-view]").forEach((b)=>'
                'b.setAttribute("aria-pressed",String(b.dataset.view==="slider")))}}'
                'catch(e){}</script>\n')

    def ring_views(self):
        """RING and GRID (WORK_RING), as words in the filters' label style, the one showing
        bracketed and in the text color ("[ RING ]  GRID"), at the right of the line over the
        grid. main.js switches between them and remembers the pick; the script after them
        shows the ring before the page does, unless the visitor picked the grid (or with
        RING_FIRST off, only if they picked the ring), so the other doesn't flash first.
        Without JavaScript, or on a phone, there's no switch, and the grid shows."""
        first = "ring" if RING_FIRST else "grid"

        def button(view, label):
            return (f'      <button class="work-view" type="button" data-view="{view}" '
                    f'aria-pressed="{str(view == first).lower()}">'
                    f'<span class="work-bracket" aria-hidden="true">[ </span>{label}'
                    f'<span class="work-bracket" aria-hidden="true"> ]</span></button>')

        return ('    <div class="work-views is-words" role="group" aria-label="View">\n'
                f'{button("ring", "Ring")}\n{button("grid", "Grid")}\n'
                '    </div>\n'
                '    <script>(()=>{let v="";try{v=localStorage.getItem("work-view")}catch(e){}'
                f'if(v!=="ring"&&v!=="grid")v="{first}";'
                'document.documentElement.classList.toggle("view-ring",v==="ring");'
                'document.querySelectorAll(".work-views [data-view]").forEach((b)=>'
                'b.setAttribute("aria-pressed",String(b.dataset.view===v)))})()</script>\n')

    def ring_item(self, p, slot):
        """One place on the ring (WORK_RING): the item's object, a link to its page or, for an
        item with no page, a button that opens the lightbox with its images, as its grid tile
        does. The object is the item's own image ("object": a cutout, PNG or WebP with a clear
        background, in the project's image folder, or for an item with no page in pieces/) or,
        until that exists, one of templates/ring.html's shapes, picked by the item's place in
        "order". Its name and 'Type · Year' are hidden: screen readers read them as the object's
        name, the lightbox copies them, and ring.js shows them in the ring's middle. A place
        past the first time around (RING_MIN_SLOTS) is a copy for the eye only: hidden from
        screen readers and the keyboard, and on an item with no page, its click goes to the
        first one's (ring.js)."""
        n = len(self.items)
        i, copy = slot % n, slot >= n
        folder = f"assets/images/{p['slug']}" if "slug" in p else PIECE_FOLDER
        rel = media_path(p["object"], folder) if p.get("object") else None
        if rel and exists(rel):
            media = f'<img src="{url_for(rel)}" alt="" loading="lazy" draggable="false">'
        else:
            if rel:
                self.missing_media.add(rel)
            media = (f'<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">'
                     f'<use href="#ring-shape-{i % RING_SHAPES + 1}"/></svg>')
        tag = self.card_tag(p) if "slug" in p else self.piece_meta(p)
        name = (f'<span class="visually-hidden"><span data-lightbox-name>{inline(p["title"])}'
                f'</span> <span data-lightbox-meta>{tag}</span></span>')
        hidden = ' tabindex="-1"' if copy else ""
        item_attrs = ' aria-hidden="true"' if copy else ""
        if "slug" in p:
            el, attrs, extra = "a", f'href="/work/{p["slug"]}/" draggable="false"{hidden}', ""
        else:
            el = "button"
            attrs = 'type="button"' + (hidden if copy else ' data-item aria-haspopup="dialog"')
            extra = "" if copy else f'            {self.piece_images(p)}\n'
        return (f'          <li class="ring-item" data-index="{i}"{item_attrs}>\n'
                f'            <{el} class="ring-object" {attrs}>'
                f'<span class="ring-media">{media}</span>{name}</{el}>\n'
                f'{extra}'
                f'          </li>')

    def ring(self):
        """The ring's markup (templates/ring.html): the items in "order", around as many times
        as RING_MIN_SLOTS asks, and in its middle the name and 'Type · Year' of the object in
        front (ring.js changes them as the ring turns, or to the object under the mouse)."""
        n = len(self.items)
        slots = n * max(1, -(-RING_MIN_SLOTS // n))
        objects = "\n".join(self.ring_item(self.items[s % n], s) for s in range(slots))
        first = self.items[0]
        tag = self.card_tag(first) if "slug" in first else self.piece_meta(first)
        return render("ring.html", objects=objects, title=inline(first["title"]), meta=tag)

    def piece_meta(self, item):
        """'Type · Year', leaving out what's empty."""
        return " · ".join(inline(item[k]) for k in ("type", "year") if item.get(k))

    @staticmethod
    def piece_srcs(item):
        """The image files of an item with no case study: its "images", or with a page of its
        works ("page"), its "gallery"'s."""
        return item.get("images") or [g["src"] for g in item.get("gallery") or ()]

    @staticmethod
    def page_url(p):
        """A Work item's page: a project's, or the page of an item's works ("page")."""
        return f"/work/{p.get('slug') or p['page']}/"

    def piece_images(self, item):
        """The images of an item with no page, waiting in a <template> until main.js copies
        them into the lightbox. The first is also its thumbnail."""
        title, alt = item["title"], item.get("alt")
        rels = [media_path(src, PIECE_FOLDER) for src in self.piece_srcs(item)]
        large = "".join(
            self.img(rel, f"{alt} ({n} of {len(rels)})" if alt and len(rels) > 1 else alt,
                     "piece", title, "eager" if n == 1 else "lazy")
            for n, rel in enumerate(rels, 1))
        return f"<template>{large}</template>"

    def opening(self):
        """Home's opening (OPENING): a cover with the film in it, its address in data-src
        (opening.js sets it only when the film plays, so a visit without it loads none of it),
        its subtitles over it as About's (since 2026-12-14; OPENING_CUES), and opening.js,
        loaded at once, not deferred, so it decides before the rest of the page
        is read (style.css keeps the page hidden until it has)."""
        for rel in (OPENING_FILM, OPENING_CUES):
            if not os.path.exists(os.path.join(ROOT, rel)):
                raise BuildError(f"{rel} is missing: make it with tools/opening/cine.py "
                                 "--web, or set OPENING to False.")
        with open(os.path.join(ROOT, OPENING_CUES), encoding="utf-8") as f:
            cues = json.load(f)
        num = lambda v: f"{float(v):g}"
        # the subtitles, as About's (about_film): each with its times in seconds into the film
        lines = "".join(
            f'<p class="film-line{" is-pop" if line.get("pop") else ""}" '
            f'data-at="{num(line["at"])}" data-to="{num(line["to"])}">{esc(line["text"])}</p>'
            for line in cues["lines"])
        src = f"{url_for(OPENING_FILM)}?v={file_version(OPENING_FILM)}"
        return ('    <div class="opening" aria-hidden="true" '
                f'data-burst="{num(cues["burst"])}" '
                f'data-burn="{num(cues["burn"][0])},{num(cues["burn"][1])}">'
                f'<video class="opening-film" data-src="{esc(src)}" muted playsinline '
                'preload="auto" disablepictureinpicture disableremoteplayback></video>'
                f'<div class="film-subtitles">{lines}</div></div>\n'
                f'    <script src="/assets/js/opening.js?v={file_version("assets/js/opening.js")}">'
                '</script>\n')

    def work_statement(self):
        """The sentence over Work's grid (since 2026-11-13, after gougoucore.com's Work, whose
        sentence says who made the work and how): "statement" in content/site.json's "work",
        in the display style, across the page. None there, no sentence. Words in *asterisks* are
        set in the accent face, Kalnia (since 2026-11-14: "I'm Kyuri, a designer"). A line break
        ("\\n") is kept as one (since 2026-12-11: "Hi, I'm Kyuri. / I'll make your products
        POP!"), and main.js sizes the sentence by those lines instead of finding its
        own split."""
        text = (self.site.get("work") or {}).get("statement")
        if not text:
            return ""
        text = "<br>".join(EMPHASIS_RE.sub(r"<em>\1</em>", inline(line))
                           for line in text.split("\n"))
        return f'      <p class="work-statement">{text}</p>\n'

    def home_mark(self):
        """Home's mark (HOME_MARK): a canvas for home-mark.js, its data-dots: the wingbeat's
        address (it fetches the frames, as flight.js does) with its fps, dot and width in cells,
        the still frame's digits (drawn at once), and POP! ({cols, rows, w}, w a character a
        cell, read across, its dot's
        width in 35ths of a cell in base 36, 0 none: a disc as wide as the square root of the ink
        it stood for, none under 0.14 of a cell). Then the sentence (site.json's work
        "statement"), for screen readers, and a bar
        at the mark's foot as Work's tiles have (since 2026-12-13, the user's pick of three:
        "타일 바처럼 이름 왼쪽으로 넣고, 오른쪽은 비워둬. 커서가 올라가서 까치가 pop으로 바뀌면 Kyuri
        Park 를 I'll make your products 로 바꿔줘"): the name at the left, nothing at the right;
        while POP! shows, the name gives way to work's "pop" ("I'll make your products"), so the
        two read as one line (home-mark.js's .is-pop)."""
        rel = HOME_MARK_BIRD or FLIGHT_DATA
        with open(os.path.join(ROOT, rel)) as f:
            flight = json.load(f)
        with open(os.path.join(ROOT, HOME_MARK_POP)) as f:
            pop = json.load(f)
        digits = "0123456789abcdefghijklmnopqrstuvwxyz"
        widths = ["0"] * (pop["cols"] * pop["rows"])
        for x, y, v in pop["cells"]:
            q = min(35, round(math.sqrt(v) * 0.98 * 35))
            if q >= 5:   # none under 0.14 of a cell
                widths[y * pop["cols"] + x] = digits[q]
        dots = json.dumps({
            "flight": flight_src(rel), "fps": flight["fps"], "dot": flight.get("dot", 1),
            "glyphs": rel == HOME_MARK_GLYPHS, "band": bool(flight.get("band")),
            "rows": flight.get("rows"), "cols": flight["cols"], "grid": flight.get("grid"), "still": flight["frames"][HOME_MARK_FRAME],
            "frame": HOME_MARK_FRAME,
            "pop": {"cols": pop["cols"], "rows": pop["rows"], "w": "".join(widths)},
        }, separators=(",", ":"))
        work = self.site.get("work") or {}
        text = work.get("statement") or ""
        words = "<br>".join(inline(line) for line in text.replace("*", "").split("\n"))
        turned = (f'<span class="home-mark-turned" aria-hidden="true">{inline(work["pop"])}</span>'
                  if work.get("pop") else "")
        band = flight.get("band")
        return (f'    <div class="home-mark{" is-band" if band else ""}">\n'
                f'      <canvas class="home-mark-dots" data-dots="{esc(dots)}" '
                + (f'style="--mark-grid: {flight.get("grid", flight["cols"])}; '
                   f'--mark-cols: {flight["cols"]}; --mark-rows: {flight["rows"]}" ' if band else "")
                + 'aria-hidden="true"></canvas>\n'
                f'      <p class="home-mark-bar"><span class="home-mark-name">'
                f'{inline(self.site["name"])}</span>{turned}</p>\n'
                + (f'      <p class="home-mark-words">{words}</p>\n' if words else "") +
                '    </div>\n'
                f'    <script src="/assets/js/home-mark.js?v={file_version("assets/js/home-mark.js")}" '
                'defer></script>\n')

    def home_name(self):
        """Home's name (HOME_NAME): the site's name, one line, in a box that home-name.js
        draws over (a canvas, data-bird: the magpie's wingbeat, HOME_NAME_BIRD's address and its
        frames a second; it draws the letters bent round the magpie on another), and work's
        sentence for screen readers."""
        with open(os.path.join(ROOT, HOME_NAME_BIRD)) as f:
            flap = json.load(f)
        dots = json.dumps({"flap": flight_src(HOME_NAME_BIRD), "fps": flap["fps"]},
                          separators=(",", ":"))
        text = (self.site.get("work") or {}).get("statement") or ""
        words = " ".join(inline(line) for line in text.replace("*", "").split("\n"))
        return ('    <div class="home-name">\n'
                f'      <p class="home-name-text"><span>{inline(self.site["name"])}'
                '</span></p>\n'
                f'      <canvas class="home-name-dots" data-bird="{esc(dots)}" aria-hidden="true"></canvas>\n'
                + (f'      <p class="visually-hidden">{words}</p>\n' if words else "") +
                '    </div>\n'
                f'    <script src="/assets/js/home-name.js?v={file_version("assets/js/home-name.js")}" '
                'defer></script>\n')

    def home_stage(self):
        """Home's stage (HOME_STAGE): a white screen a window tall at Home's top, its canvas
        (data-bird: the film's magpie's dots, home-stage.js draws them), an arrow down to the
        work, and the trial's switch (HOME_STAGE_SWITCH, before it, so its pick is set first)."""
        if not os.path.exists(os.path.join(ROOT, HOME_STAGE)):
            raise BuildError(f"{HOME_STAGE} is missing: run python3 tools/opening/stage.py.")
        src = f"{url_for(HOME_STAGE)}?v={file_version(HOME_STAGE)}"
        return (HOME_STAGE_SWITCH +
                '    <section class="home-stage" aria-label="A magpie">\n'
                f'      <canvas class="stage-canvas" data-bird="{esc(src)}" aria-hidden="true"></canvas>\n'
                f'      <a class="stage-down" href="#work-panel" aria-label="Work">{FILM_ICONS["down"]}</a>\n'
                '    </section>\n'
                f'    <script src="/assets/js/home-stage.js?v={file_version("assets/js/home-stage.js")}" defer></script>\n')

    def home_snow(self):
        """Home's snow (HOME_SNOW): a screen a window tall at Home's top, its canvases (the
        snow, home-snow.js draws it; the flakes), the name pressed into it (as text too: what
        shows without WebGL, and what screen readers read), its note, its switch, and an arrow
        down to the work."""
        home = need(self.site, "home", "content/site.json")
        name = esc(home.get("snowName") or self.site["name"].split()[0])
        lines = [inline(x) for x in home.get("snow") or []]
        note = "".join(f"<span>{x}</span>" for x in lines[:-1]) + (f"<b>{lines[-1]}</b>" if lines else "")
        dots = "<i></i>" * 5
        return ('    <section class="home-snow" aria-label="Snow">\n'
                f'      <p class="snow-name">{name}</p>\n'
                '      <canvas class="snow-canvas" aria-hidden="true"></canvas>\n'
                '      <canvas class="snow-flakes" aria-hidden="true"></canvas>\n'
                + (f'      <p class="snow-note">{note}</p>\n' if note else "") +
                '      <button class="snow-switch" type="button" aria-pressed="true">'
                f'<span class="snow-dots" aria-hidden="true">{dots}</span>'
                '<span>Snow <span class="snow-state">on</span></span></button>\n'
                f'      <a class="snow-down" href="#work-panel" aria-label="Work">{FILM_ICONS["down"]}</a>\n'
                '    </section>\n'
                f'    <script src="/assets/js/home-snow.js?v={file_version("assets/js/home-snow.js")}" defer></script>\n')

    def build_work(self):
        """The sentence (work_statement), then one grid of tiles, edge to edge (since
        2026-11-13, after gougoucore.com's Work), under the All / Digital / Brand / Physical
        toggle when WORK_FILTERS is on (main.js shows one filter at a time). Without JavaScript,
        there's no toggle and it shows them all. With HOME_TRACK off (since 2026-11-10) it's the
        site's first page, at /, under Home's opening. With WORK_VIEWS on, the same items on the
        track too, the slider, under the GRID / SLIDER switch (work_views). The sentence and the
        switches sit inside the header's gutters (.wrap, with no --page-max on .work-head since
        2026-11-15, the sentence filling it); the grid runs from the window's edge to edge,
        so main has no .wrap here."""
        s = self.site
        tabs = "\n".join(self.work_tab(name) for name in ("all", *CATEGORIES))
        has_lead = any(self.is_lead(p) for p in self.items)
        places, grid_class = [None] * len(self.items), ""
        if has_lead:
            (desktop, desktop_ends, desktop_rest), (phone, phone_ends, phone_rest) = (
                self.work_layout(self.items, cols) for cols in (3, 2))
            places = [((d, ph), (de, pe)) for d, ph, de, pe
                      in zip(desktop, phone, desktop_ends, phone_ends)]
            grid_class = f" has-lead rest-desktop-{desktop_rest} rest-phone-{phone_rest}"
        cards = "\n".join(self.work_card(p, i, places[i]) for i, p in enumerate(self.items))
        lightbox = (render("lightbox.html")  # for the items with no page of their own
                    if len(self.items) > len(self.pages) else "")
        views = slider = ring = ""
        if WORK_VIEWS:
            views = self.work_views()
            slider = (f'{self.track(self.items, "lazy")}    <script src="/assets/js/track.js'
                      f'?v={file_version("assets/js/track.js")}" defer></script>\n')
        elif WORK_RING:
            views = self.ring_views()
            ring = (f'{self.ring()}    <script src="/assets/js/ring.js'
                    f'?v={file_version("assets/js/ring.js")}" defer></script>\n')
        head = (("" if HOME_SNOW or HOME_PLAIN or HOME_MARK or HOME_NAME or HOME_STAGE
                 else self.work_statement())
                + (render("work-tabs.html", tabs=tabs) if WORK_FILTERS else "") + views)
        if head:
            head = f'    <div class="work-head wrap">\n{head}    </div>\n'
        if HOME_SNOW:
            head = self.home_snow() + head
        elif HOME_PLAIN:
            pass
        elif HOME_NAME:
            head = self.home_name() + head
        elif HOME_STAGE:
            head = self.home_stage() + head
        elif HOME_MARK:
            head = self.home_mark() + head
        content = render("work.html", cards=cards, lightbox=lightbox,
                         head=head, slider=slider, ring=ring, axes=self.axes("      "),
                         grid_class=grid_class)
        if OPENING and not HOME_TRACK:
            content = self.opening() + content
        rel, path, title = (("work/index.html", "/work/", f"Work — {s['name']}") if HOME_TRACK
                            else ("index.html", "/", s["title"]))
        self.page(rel, "work", path, title, s["description"], content, "page-work",
                  current="work", image=self.og_image())
        # The slider repeats the grid's items, so its notes aren't counted twice in the report.
        self.placeholder_counts["work"] -= len(PLACEHOLDER_RE.findall(slider + ring))

    def archive_tile(self, item, box, loading, ref="", tag=""):
        """An image on Archive with nothing under it, linking to the image itself; its number
        names the link for screen readers only. Every tile is one shape (--tile-ratio, since
        2026-11-13, after gougoucore.com's Lab), the image cropped to fill it; the lightbox
        shows it whole. main.js opens the lightbox instead, with a copy of the image and the
        caption and date from the text under the tile, which it hides; without JavaScript, the
        link opens the image and the caption and date show under it. Until the file exists, the
        tile is a plain gray block and a <template> holds the labeled gray image the lightbox
        shows in its place, in the shape of box."""
        number = esc(item["id"])
        rel = media_path(item["src"], ARCHIVE_FOLDER)
        meta = " · ".join(x for x in (ref, inline(item.get("date") or ""), archive_link(item)) if x)
        alt, title = item.get("alt") or "", f"Archive {item['id']}"
        thumb = self.tile_image(rel, "archive", title, loading, alt=alt, sizes=ARCHIVE_SIZES)
        if thumb:
            href, large = url_for(rel), ""
        else:
            href = url_for(placeholder_rel(rel))
            large = (f'          <template>'
                     f'{self.img(rel, alt, "archive", title, "eager", decorative=True, box=box)}'
                     f'</template>\n')
        if item.get("caption"):
            name = f'<span class="archive-name" data-lightbox-name>{inline(item["caption"])}</span>'
        else:  # names the lightbox for screen readers, with nothing on screen
            name = (f'<span class="archive-name visually-hidden" data-lightbox-name>'
                    f'Image {number}</span>')
        return (f'        <li class="archive-item">\n'
                + (f'          {tag}\n' if tag else '') +
                f'          <a class="archive-tile" href="{href}" data-item aria-haspopup="dialog">\n'
                f'            <span class="archive-media">{thumb}</span>\n'
                f'            <span class="visually-hidden">Image {number}</span>\n'
                f'          </a>\n'
                f'          <p class="archive-text">{name} <span class="archive-date" '
                f'data-lightbox-meta>{meta}</span></p>\n'
                f'{large}'
                f'        </li>')

    def scales(self):
        """content/site.json's "scales": the sizes of thing the user's work comes in, in order,
        each {"name", "field", "note"}; Archive's columns and About's title block."""
        rows = self.site.get("scales") or []
        for i, row in enumerate(rows):
            need(row, "name", f"content/site.json: scales[{i}]")
        return rows

    @staticmethod
    def about_name(scale):
        """A scale's name on About's globe and its key: its "aboutName" if it has one, else its
        name (since 2026-11-25, the user's ask: the words on About to be ones that say who they
        are, Object, Branding, Digital, Space, while Archive keeps Page and Screen)."""
        return scale.get("aboutName") or scale["name"]

    @staticmethod
    def scale_id(scale):
        return re.sub(r"[^a-z0-9]+", "-", scale["name"].lower()).strip("-")

    def archive_plan(self):
        """Archive as an architect's plan (ARCHIVE_PLAN, since 2026-11-22): the scales across
        (site.json's "scales"), named axis bubbles A, B, C, D over their columns, and each image
        in its scale's column, one under another in the file's order, numbered down it, A01,
        A02, in a tag in its corner, as an architect numbers a set's sheets by discipline. A
        column with none stays white with its letter alone. In the lightbox an image's caption
        line starts with its number and scale: "A01 · Object". Each column is a target,
        /archive/#object (About's scales link them). Returns None when there are no scales."""
        scales = self.scales()
        if not scales:
            return None
        keys = [x["name"].lower() for x in scales]
        cols = {}
        for item in self.archive:
            sc = (item.get("scale") or "").lower()
            if sc not in keys:
                raise BuildError(f'content/archive.json: {item.get("id")}: "scale" must be one '
                                 f'of {", ".join(x["name"] for x in scales)}.')
            cols.setdefault(keys.index(sc), []).append(item)
        bays, n = [], 0
        for c, scale in enumerate(scales):
            letter, name = AXIS_LETTERS[c], inline(scale["name"])
            items = cols.get(c, [])
            head = (f'        <section class="plan-bay{"" if items else " is-empty"}" '
                    f'id="{self.scale_id(scale)}" aria-label="{esc(scale["name"])}">')
            if not items:
                bays.append(f'{head}<p class="plan-ref" aria-hidden="true">{letter}</p>'
                            '</section>')
                continue
            tiles = []
            for k, item in enumerate(items, 1):
                ref = f"{letter}{k:02d}"
                tiles.append(self.archive_tile(
                    item, ARCHIVE_BOXES[n % len(ARCHIVE_BOXES)], "eager" if k == 1 else "lazy",
                    f"{ref} · {name}", f'<p class="plan-ref" aria-hidden="true">{ref}</p>'))
                n += 1
            bays.append(f'{head}\n          <ul class="plan-items">\n' + "\n".join(tiles)
                        + '\n          </ul>\n        </section>')
        return (f'    <div class="plan" style="--cols: {len(scales)}">\n'
                + self.axes("      ", [x["name"] for x in scales])
                + '      <div class="plan-bays">\n' + "\n".join(bays) + '\n      </div>\n'
                '    </div>\n')

    def story(self, scale, cls):
        """A scale's "touches" as a short list, in order, the first an open mark (where it
        began), the rest solid, each its place and what it was, then its "unreached" in the
        display face's italic: Space's story (the user's ask, 2026-11-23: show who they are,
        honestly), as on About's orbits. Nothing without touches."""
        touches = scale.get("touches") or []
        if not touches:
            return ""
        rows = "".join(
            f'<li><span class="{cls}-at">{inline(t["at"])}</span> '
            f'<span class="{cls}-what">{inline(t.get("what") or "")}</span></li>'
            for t in touches)
        note = (f'<p class="{cls}-note">{inline(scale["unreached"])}</p>'
                if scale.get("unreached") else "")
        return f'<ol class="{cls}">{rows}</ol>{note}'

    def archive_binder(self):
        """Archive as a binder of tracing-paper sheets (ARCHIVE_BINDER, since 2026-11-23, the
        user's ask: Archive with more of who they are and a story, after their moodboards: a
        journal's punched pages, a vellum book, layered tracing sheets, a loose grid of objects
        with small labels). One sheet a scale (site.json's "scales", smallest first: A Object,
        B Page, C Screen, D Space), each punched for a binder down its left edge: at its left
        its bubble and name, the field it comes from, the user's own line about it, and for a
        scale with "touches" its story (story); at its right its images, loose on a faint
        drawing grid, each in its own size, its number and scale under it (A01 · Object), as a
        set's sheets are numbered by discipline. With JavaScript each sheet stays as the next
        one is laid over it, and each is tracing paper, so the one under shows through, soft
        (main.js sets where each stops, style.css draws them). A scale with no images yet
        says so in its sheet. Each sheet is a target, /archive/#object (About's scales link
        them). Returns None when there are no scales."""
        scales = self.scales()
        if not scales:
            return None
        keys = [x["name"].lower() for x in scales]
        cols = {}
        for item in self.archive:
            sc = (item.get("scale") or "").lower()
            if sc not in keys:
                raise BuildError(f'content/archive.json: {item.get("id")}: "scale" must be one '
                                 f'of {", ".join(x["name"] for x in scales)}.')
            cols.setdefault(keys.index(sc), []).append(item)
        last = AXIS_LETTERS[len(scales) - 1]
        sheets, n = [], 0
        for c, scale in enumerate(scales):
            letter, name = AXIS_LETTERS[c], inline(scale["name"])
            items = cols.get(c, [])
            tiles = []
            for k, item in enumerate(items, 1):
                tiles.append(self.archive_tile(
                    item, ARCHIVE_BOXES[n % len(ARCHIVE_BOXES)],
                    "eager" if c == 0 and k <= 2 else "lazy", f"{letter}{k:02d} · {name}"))
                n += 1
            field = (f'          <p class="sheet-field">{inline(scale["field"])}</p>\n'
                     if scale.get("field") else "")
            note = (f'          <p class="sheet-note">{inline(scale["note"])}</p>\n'
                    if scale.get("note") else "")
            story = self.story(scale, "sheet-story")
            count = f'{len(items):02d} piece{"" if len(items) == 1 else "s"}'
            body = ('        <ul class="sheet-items">\n' + "\n".join(tiles)
                    + '\n        </ul>\n') if items else (
                    '        <p class="sheet-empty">Nothing filed here yet.</p>\n')
            sheets.append(
                f'      <section class="sheet{" is-unreached" if scale.get("unreached") else ""}" '
                f'id="{self.scale_id(scale)}" aria-labelledby="sheet-{letter.lower()}">\n'
                '        <div class="sheet-head">\n'
                f'          <h2 class="sheet-name" id="sheet-{letter.lower()}">'
                f'<span class="bubble" aria-hidden="true">{letter}</span>{name}</h2>\n'
                f'          <p class="sheet-number">Sheet {letter} / {last} · {count}</p>\n'
                f'{field}{note}'
                + (f'          {story}\n' if story else "") +
                '        </div>\n'
                f'{body}'
                '      </section>')
        return ('    <div class="binder">\n' + "\n".join(sheets) + '\n    </div>\n')

    @staticmethod
    def roman(n):
        """1 to 3999 in Roman numerals, as a sequence's stations are numbered: 4 is IV."""
        out = ""
        for value, letters in ((1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"),
                               (90, "XC"), (50, "L"), (40, "XL"), (10, "X"), (9, "IX"),
                               (5, "V"), (4, "IV"), (1, "I")):
            while n >= value:
                out, n = out + letters, n - value
        return out

    def archive_station(self, item, box, loading, numeral, name, side):
        """One image as a station on Archive's axis (archive_sequence): the image in its own
        shape (--r, from the file, or the gray box's until it exists), on the axis's left or
        right (side), linking to itself as Archive's tiles do (the lightbox opens it); beside it
        its number in a filled bubble, its scale and date in the label style, and its caption
        in the text's italic, as a sheet's stations are called out. The lightbox's caption line
        starts with its number: "III · Page · 2025-08"."""
        number = esc(item["id"])
        rel = media_path(item["src"], ARCHIVE_FOLDER)
        alt, title = item.get("alt") or "", f"Archive {item['id']}"
        thumb = self.tile_image(rel, "archive", title, loading, alt=alt, sizes=SEQUENCE_SIZES)
        w, h = (media_size(rel) if thumb else None) or box
        if thumb:
            href, large = url_for(rel), ""
        else:
            href = url_for(placeholder_rel(rel))
            large = (f'          <template>'
                     f'{self.img(rel, alt, "archive", title, "eager", decorative=True, box=box)}'
                     f'</template>\n')
        if item.get("caption"):
            caption = (f'<span class="seq-caption" data-lightbox-name>'
                       f'{inline(item["caption"])}</span>')
        else:  # names the lightbox for screen readers, with nothing on screen
            caption = (f'<span class="seq-caption visually-hidden" data-lightbox-name>'
                       f'Image {number}</span>')
        meta = " · ".join(x for x in (name, inline(item.get("date") or ""), archive_link(item))
                          if x)
        return (f'          <li class="seq-station is-{side}" style="--r: {w} / {h}">\n'
                f'            <a class="seq-figure" href="{href}" data-item aria-haspopup="dialog">\n'
                f'              <span class="archive-media">{thumb}</span>\n'
                f'              <span class="visually-hidden">Image {number}</span>\n'
                f'            </a>\n'
                f'            <p class="seq-label"><span class="seq-no" aria-hidden="true">'
                f'{numeral}</span><span class="seq-meta" data-lightbox-meta>'
                f'<span class="seq-ref">{numeral} · </span>{meta}</span>{caption}</p>\n'
                f'{large}'
                f'          </li>')

    def archive_sequence(self):
        """Archive as one drawing that tells one story (ARCHIVE_SEQUENCE, since 2026-11-24, the
        user's ask, after an architecture student's masterplan sequence on their Pinterest: one
        axis, fragments of images along it, numbered stations, brackets, a scale bar). One axis
        down the page (the window's middle from 1200px, near its left edge under that), and
        along it the scales in order (site.json's "scales", smallest first), each a stretch of
        it: at the left its bubble and name, its count, the field it comes from and the user's
        own line, in a bracket as long as its stretch (from 1200px the words stay in view while
        it scrolls by); on the axis its images, in the file's order, each a station
        (archive_station), numbered I, II, III down the whole axis, left and right of it in
        turn, each scale's a little wider than the one before, as the things get bigger. A
        scale with "unreached" (Space, the architect the user wanted to be) is drawn dashed,
        and its "touches" are marked on it before its images, the first an open mark where it
        began, each after it a short solid stretch, its place and what it was beside it; where
        the axis ends, its "unreached" in the display face's italic, "I never became one.". At
        the foot, a scale bar of the scales, each longer than the one before, the last dashed,
        and the legend (scalesDrawing's "legend": solid, dashed). Each stretch is a target,
        /archive/#object (About's scales link them). Returns None when there are no scales."""
        scales = self.scales()
        if not scales:
            return None
        cols = self.archive_by_scale(scales)
        groups, n = [], 0
        for c, scale in enumerate(scales):
            letter, name = AXIS_LETTERS[c], inline(scale["name"])
            items = cols.get(c, [])
            stations = []
            for item in items:
                n += 1
                stations.append(self.archive_station(
                    item, ARCHIVE_BOXES[(n - 1) % len(ARCHIVE_BOXES)],
                    "eager" if n <= 2 else "lazy", self.roman(n), name,
                    "left" if n % 2 else "right"))
            count = f'{len(items):02d} piece{"" if len(items) == 1 else "s"}'
            field = (f'          <p class="seq-field">{inline(scale["field"])}</p>\n'
                     if scale.get("field") else "")
            note = (f'          <p class="seq-note">{inline(scale["note"])}</p>\n'
                    if scale.get("note") else "")
            touches = ""
            if scale.get("touches"):
                rows = "\n".join(
                    f'          <li><span class="seq-at">{inline(t["at"])}</span>'
                    f'<span class="seq-what">{inline(t.get("what") or "")}</span></li>'
                    for t in scale["touches"])
                touches = f'        <ol class="seq-touches">\n{rows}\n        </ol>\n'
            body = ('        <ol class="seq-stations">\n' + "\n".join(stations)
                    + '\n        </ol>\n') if stations else ""
            end = (f'        <p class="seq-end">{inline(scale["unreached"])}</p>\n'
                   if scale.get("unreached") else "")
            unreached = " is-unreached" if scale.get("unreached") else ""
            groups.append(
                f'      <section class="seq-group{unreached}" id="{self.scale_id(scale)}" '
                f'style="--k: {c}" aria-labelledby="seq-{letter.lower()}">\n'
                '        <span class="seq-bracket" aria-hidden="true"></span>\n'
                '        <div class="seq-head">\n'
                f'          <h2 class="seq-name" id="seq-{letter.lower()}">'
                f'<span class="bubble" aria-hidden="true">{letter}</span>{name}</h2>\n'
                f'          <p class="seq-count">{count}</p>\n'
                f'{field}{note}'
                '        </div>\n'
                f'{touches}{body}{end}'
                '      </section>')
        bar = "".join(
            f'<li class="{"is-unreached" if x.get("unreached") else ""}" '
            f'style="--u: {i + 2}">{inline(x["name"])}</li>'
            for i, x in enumerate(scales))
        legend = (self.site.get("scalesDrawing") or {}).get("legend") or []
        legend = "".join(f'<li class="is-{kind}">{inline(words)}</li>'
                         for kind, words in zip(("solid", "dashed"), legend))
        key = ('      <div class="seq-key" aria-hidden="true">\n'
               f'        <ol class="scale-bar">{bar}</ol>\n'
               + (f'        <ul class="seq-legend">{legend}</ul>\n' if legend else "") +
               '      </div>\n')
        return ('    <div class="sequence">\n' + "\n".join(groups) + '\n' + key + '    </div>\n')

    def archive_by_scale(self, scales):
        """content/archive.json's items gathered by their "scale" (one of site.json's "scales",
        by name), in the file's order: {scale's index: [items]}."""
        keys = [x["name"].lower() for x in scales]
        cols = {}
        for item in self.archive:
            sc = (item.get("scale") or "").lower()
            if sc not in keys:
                raise BuildError(f'content/archive.json: {item.get("id")}: "scale" must be one '
                                 f'of {", ".join(x["name"] for x in scales)}.')
            cols.setdefault(keys.index(sc), []).append(item)
        return cols

    # The map's drawing (map_layout), in percent of the sheet's width, from 768px ("wide") and
    # on phones ("tall"). No grid and no columns (since 2026-11-24 night, the user's ask: their
    # interests and their eye, freely, not sorted into A B C D): image after image, a width
    # from "sizes" and its middle at the next of "spots" across the sheet, in turn, so big and
    # small, left and right, mix as on a pinboard; each starts "step" (the next of them) of
    # the way down the one before (a little on a wide sheet, so they sit side by side, more on
    # a phone's) and, if it would cover more than MAP_OVERLAP of any image
    # already down (of the smaller one), lower, so every one shows; one very tall is kept
    # narrower, no more than MAP_TALLEST times its width tall. Room over the first and under
    # the last: top, foot.
    MAP_SHAPES = {
        "wide": {"sizes": (30, 22, 18, 26, 21, 32, 17, 24),
                 "spots": (19, 54, 86, 35, 80, 17, 52, 84),
                 "step": (0.1, 0.22, 0.05, 0.18, 0.12, 0.04, 0.2, 0.08), "top": 4, "foot": 4,
                 "near": 0.04, "gap": 11},
        "tall": {"sizes": (62, 44, 50, 40, 66, 46, 42, 56),
                 "spots": (24, 82, 30, 80, 22, 84, 28, 80),
                 "step": (0.42, 0.55, 0.36, 0.6, 0.45, 0.4, 0.52, 0.46), "top": 5, "foot": 6,
                 "near": 0.3, "gap": 22},
    }
    MAP_OVERLAP, MAP_TALLEST = 0.14, 1.3

    @classmethod
    def map_layout(cls, ratios, shape, groups=None):
        """Where a map's images go (archive_map). ratios: each image's shape, width / height,
        in the map's order. groups (ARCHIVE_MAP_GROUPS): each image's (field, project); a new
        field starts "gap" under everything above it, back at the first of "spots" and
        "sizes", and the next image of the same project only "near" of the way down the one
        before, so it sits beside it. Returns {"ratio": the sheet's "width / height", "pieces": per image
        (x, y, w), its top left corner and width, "pins": per image (x, y, side), where the
        thread meets it: the top corner facing the image before ("left" or "right")}; x and w
        in percent of the sheet's width, y of its height."""
        s = cls.MAP_SHAPES[shape]
        rects = []

        def covered(a, b):  # how much of the smaller of two rects the other covers
            ox = min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0])
            oy = min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1])
            if ox <= 0 or oy <= 0:
                return 0
            return ox * oy / min(a[2] * a[3], b[2] * b[3])

        k = -1  # the image's place in its field (in the map, without groups)
        for i, r in enumerate(ratios):
            here, before = (groups[i], groups[i - 1]) if groups and i else (None, None)
            new_field = bool(here) and here[0] != before[0]
            k = 0 if new_field else k + 1
            size = s["sizes"][k % len(s["sizes"])]
            w = min(size, size * cls.MAP_TALLEST * r)
            h = w / r
            x = max(0.0, min(s["spots"][k % len(s["spots"])] - w / 2, 100 - w))
            y = s["top"]
            if new_field:
                y = max(ry + rh for _, ry, _, rh in rects) + s["gap"]
            elif rects:
                step = s["near"] if here and here == before else s["step"][k % len(s["step"])]
                y = rects[-1][1] + step * rects[-1][3]
            while any(covered((x, y, w, h), q) > cls.MAP_OVERLAP for q in rects):
                y += 0.5
            rects.append((x, y, w, h))
        tall_ = max((y + h for _, y, _, h in rects), default=s["top"]) + s["foot"]

        def py(y):
            return round(y / tall_ * 100, 2)

        pins = []
        for i, (x, y, w, _) in enumerate(rects):
            before = rects[i - 1] if i else None
            right = bool(before) and before[0] + before[2] / 2 > x + w / 2
            pins.append((round(x + w, 2) if right else round(x, 2), py(y),
                         "right" if right else "left"))
        return {
            "ratio": f"100 / {tall_:.2f}",
            "pieces": [(round(x, 2), py(y), round(w, 2)) for x, y, w, _ in rects],
            "pins": pins,
        }

    def archive_in_time(self):
        """content/archive.json's items in time's order, oldest first: by "date" as written
        (2019, 2019-05: so the year first), those without one after them in the file's
        order."""
        return [it for _, it in sorted(
            enumerate(self.archive),
            key=lambda p: (0, str(p[1]["date"]), p[0]) if p[1].get("date") else (1, "", p[0]))]

    # The board's drawing (board_layout), in percent of the sheet's width: from 768px ("wide")
    # two columns, "width" wide, starting at "cols", the second "drop" lower; on phones ("tall")
    # one. A group's title takes "title" over its images, and the next group in a column
    # starts "gap" under the one before.
    BOARD_SHAPES = {
        "wide": {"cols": (0, 53), "width": 47, "drop": (0, 7), "title": 7, "gap": 9, "foot": 3},
        "tall": {"cols": (0,), "width": 100, "drop": (0,), "title": 17, "gap": 14, "foot": 4},
    }
    # A row of a group, by how many images are in it: their widths, in percent of the group's
    # width, where their middles go, and how far down each starts, in heights of the row's
    # first; every other row mirrored, so rows don't line up. A project's images take a row of
    # their own (three at most to a row), circled by its loop; the others go two to a row, a
    # row starting BOARD_RISE of its shortest image's height up into the one before, as a
    # collage. No image covers another (since 2026-11-25, the user's ask, once they were in
    # their own colors and an overlap hid a poster's name): a row's images are pushed apart
    # sideways to BOARD_GAP between them, and one comes lower until it's BOARD_GAP clear of
    # every image already down (they overlapped up to 16% of the smaller one before).
    # A loop is an ellipse round its images' box, BOARD_LOOP (wider, taller) times its half
    # width and height plus BOARD_PAD, so their corners just cross it, as a pencil loop does,
    # and it's drawn under them; nothing else comes within BOARD_CLEAR of it (all in percent of
    # the group's width).
    BOARD_ROWS = {
        1: ((46,), (32,), (0,)),
        2: ((50, 42), (28, 73), (0, 0.1)),
        3: ((34, 28, 32), (18, 51, 83), (0, 0.14, 0.05)),
    }
    BOARD_GAP, BOARD_RISE = 2.5, 0.1
    BOARD_LOOP, BOARD_PAD, BOARD_CLEAR = (1.08, 1.16), 3, 4
    # A group's lead (an image with "lead": true in archive.json, one a scale; since
    # 2026-11-25, the user's ask: a way in, big against the others) comes first in its group,
    # with its project first, at the group's left, BOARD_LEAD (its widest, its tallest) of the
    # group's width; when the room beside it is BOARD_BESIDE wide or more, the next images of
    # its project (or, with none, the next loose ones) stack there as long as they fit by its
    # side, and the rest go in rows under it.
    BOARD_LEAD, BOARD_BESIDE = (82, 90), 22
    BOARD_TURNS = (-3, 2.5, -2, 3.5)  # each loop's slant, in degrees, in turn

    @classmethod
    def board_lead(cls, ratios):
        """A group's lead and the images by its side (board_group): ratios, its unit's, the
        lead's first. Returns their rects (x, y, w, h), in percent of the group's width."""
        widest, tallest = cls.BOARD_LEAD
        w = min(widest, tallest * ratios[0])
        h = w / ratios[0]
        rects, x = [(0.0, 0.0, w, h)], w + cls.BOARD_GAP
        room, y = 100 - x, 0.0
        if room >= cls.BOARD_BESIDE:
            for r in ratios[1:]:
                bw = min(room, room * cls.MAP_TALLEST * r)
                if y + bw / r > h + cls.BOARD_GAP:
                    break
                rects.append((x, y, bw, bw / r))
                y += bw / r + cls.BOARD_GAP
        return rects

    @classmethod
    def board_group(cls, units, lead=False):
        """One group's images in rows (board_layout). units: (project or None, [ratios]) in
        order; lead: the first unit's first image is the group's lead (board_lead). Returns
        the images' rects (x, y, w, h) and per unit with a project (project, first, end, (cx,
        cy, rx, ry)), the rects that are its and its loop, all in percent of the group's
        width."""
        rects, spans, before, row = [], [], [], 0
        floor = 0.0  # the lowest a loop above reaches, plus BOARD_CLEAR

        def near(a, b):  # less than BOARD_GAP apart both ways: overlapping, or nearly
            ox = min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0]) + cls.BOARD_GAP
            oy = min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1]) + cls.BOARD_GAP
            return ox > 1e-6 and oy > 1e-6

        def loop(part):
            bx, by = min(r[0] for r in part), min(r[1] for r in part)
            bw = max(r[0] + r[2] for r in part) - bx
            bh = max(r[1] + r[3] for r in part) - by
            cx = bx + bw / 2
            rx = min(bw / 2 * cls.BOARD_LOOP[0] + cls.BOARD_PAD, cx + 2, 102 - cx)
            return cx, by + bh / 2, rx, bh / 2 * cls.BOARD_LOOP[1] + cls.BOARD_PAD

        for u, (project, ratios) in enumerate(units):
            first = len(rects)
            size = 3 if project else 2
            j = 0
            if lead and u == 0 and ratios:  # the lead and those by its side, at the top
                line = cls.board_lead(ratios)
                rects += line
                before, row, j = line, row + 1, 1
                ratios = ratios[len(line):]
            for j, chunk in enumerate((ratios[i:i + size] for i in range(0, len(ratios), size)),
                                      start=j):
                widths, spots, drops = cls.BOARD_ROWS[len(chunk)]
                if row % 2:
                    spots = [100 - s for s in spots]
                if not rects:
                    top = 0.0
                elif j:  # the unit's next row: a little up into the one before, as a collage
                    top = (max(y + h for _, y, _, h in before)
                           - cls.BOARD_RISE * min(h for *_, h in before))
                else:  # a unit's first row: under all above, loops included
                    top = max(floor, max(y + h for _, y, _, h in rects) + cls.BOARD_CLEAR)
                sizes = [(w, w / r) for w, r in
                         ((min(widths[i], widths[i] * cls.MAP_TALLEST * r), r)
                          for i, r in enumerate(chunk))]
                # across: each at its spot, then, from the left, pushed apart to BOARD_GAP
                # between them, the row kept on the sheet (its widths add up to less than it)
                xs = [max(0.0, min(spots[i] - w / 2, 100 - w)) for i, (w, _) in enumerate(sizes)]
                by_x = sorted(range(len(xs)), key=xs.__getitem__)
                for lo, hi in zip(by_x, by_x[1:]):
                    xs[hi] = max(xs[hi], xs[lo] + sizes[lo][0] + cls.BOARD_GAP)
                spill = max(x + w for x, (w, _) in zip(xs, sizes)) - 100
                xs = [max(0.0, x - max(0.0, spill)) for x in xs]
                line = []
                for i, (w, h) in enumerate(sizes):
                    x = xs[i]
                    y = top + drops[i] * (line[0][3] if line else h)
                    while any(near((x, y, w, h), q) for q in rects + line):
                        y += 0.5
                    line.append((x, y, w, h))
                rects += line
                before, row = line, row + 1
            if project:
                # its loop clear of all above: the unit moves down if its loop would reach up
                cx, cy, rx, ry = loop(rects[first:])
                above = max((y + h for _, y, _, h in rects[:first]), default=None)
                if above is not None:
                    shift = max(0.0, max(above, floor) + cls.BOARD_CLEAR - (cy - ry))
                    rects[first:] = [(x, y + shift, w, h) for x, y, w, h in rects[first:]]
                    cy += shift
                spans.append((project, first, len(rects), (cx, cy, rx, ry)))
                floor = cy + ry + cls.BOARD_CLEAR
        return rects, spans

    @classmethod
    def board_layout(cls, groups, shape):
        """Where the board's parts go (archive_board). groups: (field, units, lead) in order,
        units and lead as board_group takes them. Returns {"ratio": the sheet's "width / height", "pieces":
        per image (x, y, w), "titles": per group (x, y), its top left corner, "loops": per
        project (cx, cy, rx, ry, turn), "tags": per project (x, y), where its name sits on its
        loop}; x, w, cx and rx in percent of the sheet's width, y, cy and ry of its height."""
        s = cls.BOARD_SHAPES[shape]
        bottoms = list(s["drop"])
        started = [False] * len(s["cols"])
        rects, titles, loops = [], [], []
        for n, (_, units, lead) in enumerate(groups):
            rel, spans = cls.board_group(units, lead)
            c = n if n < len(bottoms) else min(range(len(bottoms)), key=bottoms.__getitem__)
            x0, k = s["cols"][c], s["width"] / 100
            top = bottoms[c] + (s["gap"] if started[c] else 0)
            started[c] = True
            titles.append((x0, top))
            y0 = top + s["title"]
            mine = [(x0 + x * k, y0 + y * k, w * k, h * k) for x, y, w, h in rel]
            ends = [y + h for _, y, _, h in mine]
            for *_, (cx, cy, rx, ry) in spans:
                loops.append((x0 + cx * k, y0 + cy * k, rx * k, ry * k))
                ends.append(y0 + (cy + ry) * k)
            rects += mine
            bottoms[c] = max(ends) if ends else y0
        tall_ = max(bottoms) + s["foot"]

        def py(y):
            return round(y / tall_ * 100, 2)

        return {
            "ratio": f"100 / {tall_:.2f}",
            "pieces": [(round(x, 2), py(y), round(w, 2)) for x, y, w, _ in rects],
            "titles": [(round(x, 2), py(y)) for x, y in titles],
            "loops": [(round(cx, 2), py(cy), round(rx, 2), py(ry),
                       cls.BOARD_TURNS[i % len(cls.BOARD_TURNS)])
                      for i, (cx, cy, rx, ry) in enumerate(loops)],
            "tags": [(round(cx + rx * 0.5, 2), py(cy - ry * 0.87)) for cx, cy, rx, ry in loops],
        }

    def archive_board(self):
        """Archive as a board of groups (ARCHIVE_MAP_BOARD, since 2026-11-25, the user's ask,
        from a moodboard page: the same field and the same project together, clearly and
        cleanly). A group a field (an image's "scale"), in site.json's "scales" order, each a
        section headed by the scale's name, its field beside it, over a tight collage of its
        images (board_layout): each project's images in a row of their own, circled by one
        loose 1px loop with the project's name and year on it, the others two to a row. Each
        image opens the lightbox with its caption, date and link, as on the map."""
        pairs = self.archive_in_groups(leads_first=True)
        items = [item for item, _ in pairs]
        boxes, groups = [], []
        for n, (item, (field, _)) in enumerate(pairs):
            box = ARCHIVE_BOXES[n % len(ARCHIVE_BOXES)]
            rel = media_path(item["src"], ARCHIVE_FOLDER)
            real = os.path.exists(os.path.join(ROOT, rel)) and media_size(rel)
            boxes.append((box, real or box))
            project = item.get("project") or None
            if not groups or groups[-1][0] != field:
                groups.append((field, []))
            units = groups[-1][1]
            if units and units[-1][0] == project:
                units[-1][1].append(n)
            else:
                units.append((project, [n]))
        ratios = [w / h for _, (w, h) in boxes]
        shaped = [(f, [(p, [ratios[n] for n in idx]) for p, idx in units],
                   bool(items[units[0][1][0]].get("lead"))) for f, units in groups]
        wide, tall = self.board_layout(shaped, "wide"), self.board_layout(shaped, "tall")
        scales = {str(sc.get("name", "")).lower(): sc for sc in self.site.get("scales") or []}

        def loops(lay):
            return "".join(
                f'<ellipse cx="{cx}%" cy="{cy}%" rx="{rx}%" ry="{ry}%" '
                f'style="transform: rotate({turn}deg)"/>' for cx, cy, rx, ry, turn in lay["loops"])

        sections, loop_no = [], 0
        for g, (field, units) in enumerate(groups):
            scale = scales.get(field) or {}
            label = f"map-group-{g + 1}"
            (x, y), (tx, ty) = wide["titles"][g], tall["titles"][g]
            title = ""
            if scale.get("name"):
                kind = (f' <span class="map-title-field">{esc(scale["field"])}</span>'
                        if scale.get("field") else "")
                title = (f'      <h2 class="map-title" id="{label}" style="--x: {x}%; --y: {y}%; '
                         f'--tx: {tx}%; --ty: {ty}%"><span class="map-title-name">'
                         f'{esc(scale["name"])}</span>{kind}</h2>\n')
            pieces, tags = [], []
            for project, idx in units:
                for n in idx:
                    pieces.append(self.board_piece(items[n], n, boxes[n], wide, tall))
                if project:
                    years = sorted({str(items[n].get("date") or "")[:4] for n in idx} - {""})
                    when = (f" · {years[0]}" + (f"–{years[-1]}" if len(years) > 1 else "")
                            if years else "")
                    (lx, ly), (tlx, tly) = wide["tags"][loop_no], tall["tags"][loop_no]
                    tags.append(f'      <p class="map-tag" style="--x: {lx}%; --y: {ly}%; '
                                f'--tx: {tlx}%; --ty: {tly}%" aria-hidden="true">'
                                f'{esc(project)}{when}</p>\n')
                    loop_no += 1
            sections.append(
                f'      <section class="map-group"'
                + (f' aria-labelledby="{label}"' if title else "") + '>\n'
                + title + '      <ol class="map-pieces">\n' + "\n".join(pieces)
                + '\n      </ol>\n' + "".join(tags) + '      </section>\n')
        return ('    <div class="atlas">\n'
                f'      <div class="map is-board" style="--ratio: {wide["ratio"]}; '
                f'--tall-ratio: {tall["ratio"]}">\n'
                '        <svg class="map-loops" aria-hidden="true" focusable="false">'
                f'<g class="is-wide">{loops(wide)}</g><g class="is-tall">{loops(tall)}</g>'
                '</svg>\n' + "".join(sections) + '      </div>\n    </div>\n')

    def board_piece(self, item, n, boxes, wide, tall):
        """One image on the board (archive_board): as on the map, without its pin."""
        box, (w, h) = boxes
        number = esc(item["id"])
        rel = media_path(item["src"], ARCHIVE_FOLDER)
        alt, title = item.get("alt") or "", f"Archive {item['id']}"
        thumb = self.tile_image(rel, "archive", title, "eager" if n < 3 else "lazy",
                                alt=alt, sizes=MAP_SIZES)
        if thumb:
            href, large = url_for(rel), ""
        else:
            href = url_for(placeholder_rel(rel))
            large = (f'          <template>'
                     f'{self.img(rel, alt, "archive", title, "eager", decorative=True, box=box)}'
                     f'</template>\n')
        date = inline(item.get("date") or "")
        meta = " · ".join(x for x in (date, archive_link(item, hidden=True)) if x)
        caption = inline(item.get("caption") or "") or f"Image {number}"
        (x, y, wd), (tx, ty, tw) = wide["pieces"][n], tall["pieces"][n]
        return (f'        <li class="map-piece">\n'
                f'          <a class="map-fig" href="{href}" style="--r: {w} / {h}; --x: {x}%; '
                f'--y: {y}%; --w: {wd}%; --tx: {tx}%; --ty: {ty}%; --tw: {tw}%" data-item '
                f'aria-haspopup="dialog">\n'
                f'            <span class="archive-media">{thumb}</span>\n'
                f'            <span class="visually-hidden">Image {number}</span>\n'
                f'          </a>\n'
                f'          <p class="visually-hidden"><span data-lightbox-name>{caption}</span> '
                f'<span data-lightbox-meta>{meta}</span></p>\n'
                f'{large}'
                f'        </li>')

    def archive_in_groups(self, leads_first=False):
        """content/archive.json's items by field and project (ARCHIVE_MAP_GROUPS), with each
        one's (field, project) for map_layout: fields in site.json's "scales" order (an
        unknown or missing "scale" after them); in a field, its projects by their oldest
        date, those with none after them in the file's order; in a project, oldest first.
        leads_first (the board's): in a field, the project with its lead (an image with
        "lead": true) first, and in it the lead first."""
        order = [str(s.get("name", "")).lower() for s in self.site.get("scales") or []]

        def when(p):  # (index, item) -> its place in time, the lead before all if leads_first
            first = 0 if leads_first and p[1].get("lead") else 1
            if p[1].get("date"):
                return (first, 0, str(p[1]["date"]), p[0])
            return (first, 1, "", p[0])

        groups = {}
        for p in enumerate(self.archive):
            field = str(p[1].get("scale") or "").lower()
            project = p[1].get("project") or f'#{p[1]["id"]}'
            groups.setdefault((field, project), []).append(p)
        keys = sorted(groups, key=lambda g: (
            order.index(g[0]) if g[0] in order else len(order), min(map(when, groups[g]))))
        out = []
        for g in keys:
            out += [(it, g) for _, it in sorted(groups[g], key=when)]
        return out

    @staticmethod
    def flow_rows(sizes, leads, cols):
        """How Archive's images run with `cols` across (ARCHIVE_GRID): in order, left to right
        and down with no gaps, as few spanning two columns as close the last row (none
        starting in the last column), and each row as tall as suits its images, one of
        ARCHIVE_ROW_RATIOS (a cell's width over its height), the one that crops them least.
        Of the ways that close the rows, the one that crops least over all, a wide image
        narrower than WIDE_MIN_PX counting against it and one with "lead" in archive.json
        for it. sizes: each image's (width, height). Returns, for each image, whether it's
        wide, whether it ends a row and its row's ratio; and the empty cells closing the last
        row when no way works."""
        from itertools import combinations
        n, need = len(sizes), (-len(sizes)) % cols

        def loss(ratio, cell):  # the share of the image cropped away in a cell of that shape
            return 1 - min(ratio, cell) / max(ratio, cell)

        def lay(wide):
            col, rows, row = 0, [], []
            for i in range(n):
                span = 2 if i in wide else 1
                if col + span > cols:
                    return None
                row.append(i)
                col = (col + span) % cols
                if col == 0:
                    rows.append(row)
                    row = []
            if row:
                rows.append(row)
            total, shapes = 0.0, {}
            for row in rows:
                cost, cell = min(
                    (sum(loss(sizes[i][0] / sizes[i][1], c * (2 if i in wide else 1))
                         for i in row), c) for c in ARCHIVE_ROW_RATIOS)
                total += cost
                shapes.update((i, cell) for i in row)
            for i in wide:
                total += max(0, WIDE_MIN_PX - sizes[i][0]) / WIDE_MIN_PX - 0.3 * leads[i]
            return total, shapes, col

        best = None
        for wide in combinations(range(n), need):
            laid = lay(set(wide))
            if laid and laid[2] == 0 and (best is None or laid[0] < best[0]):
                best = (laid[0], set(wide), laid[1])
        wide, shapes = (best[1], best[2]) if best else (set(), lay(set())[1])
        flags, ends, col = [], [], 0
        for i in range(n):
            col = (col + (2 if i in wide else 1)) % cols
            flags.append(i in wide)
            ends.append(col == 0)
        return flags, ends, [shapes[i] for i in range(n)], 0 if best else (-n) % cols

    @staticmethod
    def placed_rows(sizes, wide, cols, fill_last=True, wrap_wide=False):
        """flow_rows' answer for wide images chosen in archive.json ("wide": true, with
        ARCHIVE_FILE_ORDER): the images placed as the browser places them, in order, left to
        right and down, a wide one spanning two columns, so on phones a row to itself. One
        that finds a single cell left in its row takes just that cell (since 2026-11-27: the
        user's rows of three, wide ones in the middle of a row, left holes on phones), and
        with fill_last, where the last row would end one cell short, its last image spans two
        if it's wide enough (WIDE_MIN_PX). Each row the shape of ARCHIVE_ROW_RATIOS that crops
        its images least. With wrap_wide, a wide one that finds a single cell left starts the
        next row instead, whole, the row before it closing on an empty cell, as the browser
        places it (COLLECTION_WIDE_WRAPS)."""
        def loss(ratio, cell):
            return 1 - min(ratio, cell) / max(ratio, cell)

        n, col, rows, row, ends = len(sizes), 0, [], [], [False] * len(sizes)
        wide = [bool(w) for w in wide]
        for i in range(n):
            if wide[i] and (cols < 2 or col + 2 > cols):
                if wrap_wide and cols >= 2 and row:
                    rows.append(row)
                    row, col = [], 0
                else:
                    wide[i] = False
            row.append(i)
            col += 2 if wide[i] else 1
            if col == cols:
                ends[i] = True
                rows.append(row)
                row, col = [], 0
        if (fill_last and row and cols - col == 1 and not wide[row[-1]]
                and sizes[row[-1]][0] >= WIDE_MIN_PX):
            wide[row[-1]], ends[row[-1]], col = True, True, 0
        if row:
            rows.append(row)
        shapes = {}
        for r in rows:
            cell = min(ARCHIVE_ROW_RATIOS, key=lambda c: sum(
                loss(sizes[i][0] / sizes[i][1], c * (2 if wide[i] else 1)) for i in r))
            shapes.update((i, cell) for i in r)
        return wide, ends, [shapes[i] for i in range(n)], (cols - col) % cols

    def archive_grid(self):
        """Archive as one grid with no gaps (ARCHIVE_GRID, since 2026-11-26, the user's asks: a
        clean grid, then "with no gaps, like gougoucore.com/13/", its Lab): every image, by
        field and project as on the board (archive_in_groups), from the window's edge to its
        edge right under the header, 2 across on phones and 3 from 768px, Work's construction
        lines between them and + marks where they cross, nothing under them (captions are in
        the lightbox). Each fills its cell; a row is as tall as suits its images, and where the
        last row wouldn't be full, one spans two columns (flow_rows). With ARCHIVE_FILE_ORDER,
        in archive.json's order, the ones it marks "wide" spanning two (placed_rows). With
        ARCHIVE_MAT, each whole on the paper with no lines, each row as tall as its tallest
        image needs (mat_rows), and an image's "cell" detail not used."""
        items = (list(self.archive) if ARCHIVE_FILE_ORDER
                 else [item for item, _ in self.archive_in_groups(leads_first=True)])
        by_id = {str(item["id"]): item for item in items}
        def cycle(item):
            return (item.get("cycle") or ()) if ARCHIVE_CYCLE else ()
        turns = {c for item in items for c in cycle(item)}
        items = [item for item in items if str(item["id"]) not in turns]
        sizes = []
        for item in items:
            rel = media_path(item["src"], ARCHIVE_FOLDER)
            sizes.append(os.path.exists(os.path.join(ROOT, rel)) and media_size(rel)
                         or ARCHIVE_BOXES[0])
        leads = [bool(item.get("lead")) for item in items]
        chosen = [bool(item.get("wide")) for item in items]
        if ARCHIVE_FILE_ORDER:
            layouts = (self.placed_rows(sizes, chosen, cols, ARCHIVE_FILL_LAST_ROW)
                       for cols in ARCHIVE_GRID_COLS)
        else:
            layouts = (self.flow_rows(sizes, leads, cols) for cols in ARCHIVE_GRID_COLS)
        (p_wide, p_ends, p_cell, p_rest), (d_wide, d_ends, d_cell, d_rest) = layouts
        if ARCHIVE_MAT:
            p_cell = self.mat_rows(sizes, p_wide, p_ends)
            d_cell = self.mat_rows(sizes, d_wide, d_ends)
        cells = [self.grid_cell(item, n + 1, (p_wide[n], d_wide[n]), (p_ends[n], d_ends[n]),
                                (p_cell[n], d_cell[n]),
                                "eager" if n < ARCHIVE_GRID_COLS[-1] else "lazy",
                                [by_id[c] for c in cycle(item)])
                 for n, item in enumerate(items)]
        rest = "".join(f" rest-{name}-{k}" for name, k in (("phone", p_rest),
                                                           ("desktop", d_rest)) if k)
        style = grid_cols(ARCHIVE_GRID_COLS)
        if ARCHIVE_MAT:
            rest += " is-mat"
            style += f"; --mat-x: {ARCHIVE_MAT_X:.4g}; --mat-y: {ARCHIVE_MAT_Y:.4g}"
        return (f'    <ol class="archive-grid is-flow{rest}" style="{style}">\n'
                + "\n".join(cells) + '\n    </ol>\n')

    @staticmethod
    def mat_rows(sizes, wide, ends):
        """With ARCHIVE_MAT, each row's shape (--row: a column's width over the row's height):
        as tall as the tallest of its images needs, whole, ARCHIVE_MAT_X of a column bare at
        its sides (a wide one two columns less those), ARCHIVE_MAT_Y above and below. sizes:
        each image's (width, height); wide and ends: as placed_rows gives them."""
        out, row = [], []
        for i in range(len(sizes)):
            row.append(i)
            if ends[i] or i == len(sizes) - 1:
                tall = max(((2 if wide[k] else 1) - 2 * ARCHIVE_MAT_X) * sizes[k][1] / sizes[k][0]
                           for k in row)
                out += [1 / (tall + 2 * ARCHIVE_MAT_Y)] * len(row)
                row = []
        return out

    def grid_cell(self, item, number, wide, ends, cell, loading, others=()):
        """One image on Archive's grid (archive_grid): a link opening the lightbox, as on the
        board, the image filling its cell, cropped round its "focus" in archive.json (a CSS
        position, "90% 50%") when its subject is off its middle, or whole with "fit": "contain"
        on its "background" color (since 2026-11-26, the user's pick in Figma: Palette's
        screens, 011, on #323232). wide, ends and cell: whether
        it spans two columns, whether it ends a row, and its row's shape (--row), on phones
        and from 768px. others: the images of its "cycle", taking turns with it in the cell
        (CYCLE_SECONDS), each with its own focus, fit and background, and its own caption for
        the lightbox (data-frame: 0 for the cell's own image, then 1, 2). An image's "motion" (a
        video in the same folder, since 2026-11-29, the user's ask: Palette's walkthrough on a
        phone, tools/tile-stage/phone.py) plays over it while it's on screen, as Work's tiles'
        loops do (main.js), the image alone with reduced motion; the lightbox plays it large.
        An image's "cell" (since 2026-12-01, the user's ask, after an analysis against
        gougoucore.com/13/: a thing set in the middle of its backdrop read as a product shot) is
        a detail of it in the cell's shape, tools/archive-grade/crop.py, shown in the cell in
        its place; the link and the lightbox still open the whole ("src": data-full, main.js),
        and its "cellMotion", the same detail of its "motion", plays in the cell, the whole
        "motion" in the lightbox."""
        rel = media_path(item["src"], ARCHIVE_FOLDER)
        alt, title = item.get("alt") or "", f"Archive {item['id']}"
        def sizes_of(it, it_rel):  # (with ARCHIVE_MAT every image whole, as "contain")
            return cell_sizes(wide, ARCHIVE_GRID_COLS, exists(it_rel) and media_size(it_rel),
                              cell, "contain" if ARCHIVE_MAT else it.get("fit"))
        def detail(key):
            """The file an image's "cell" or "cellMotion" names, if it's there."""
            if not item.get(key):
                return None
            d_rel = media_path(item[key], ARCHIVE_FOLDER)
            if exists(d_rel):
                return d_rel
            self.missing_media.add(d_rel)
            return None
        c_rel = detail("cell") if exists(rel) and not ARCHIVE_MAT else None
        shown = c_rel or rel
        sizes = sizes_of(item, shown)
        thumb = self.tile_image(shown, "archive", title, loading, alt=alt, sizes=sizes)
        if thumb and c_rel:
            w, h = media_size(rel)
            thumb = thumb.replace("<img ", f'<img data-full="{url_for(rel)}" '
                                           f'data-full-width="{w}" data-full-height="{h}" ', 1)
        large = ""
        if thumb:
            href = url_for(rel)
        else:
            href = url_for(placeholder_rel(rel))
            box = ARCHIVE_BOXES[(number - 1) % len(ARCHIVE_BOXES)]
            large = (f'          <template>'
                     f'{self.img(rel, alt, "archive", title, "eager", decorative=True, box=box)}'
                     f'</template>\n')
        frames = []  # (image, its caption) of each image taking turns, the cell's own first
        if thumb:
            for other in others:
                o_rel = media_path(other["src"], ARCHIVE_FOLDER)
                o_img = self.tile_image(o_rel, "archive", f"Archive {other['id']}", "lazy",
                                        alt=other.get("alt") or "",
                                        sizes=sizes_of(other, o_rel))
                if o_img:
                    look = (f'--fit: {esc(other.get("fit") or "cover")}; '
                            f'--focus: {esc(other.get("focus") or "50% 50%")}; '
                            f'--backdrop: {esc(other.get("background") or "transparent")}')
                    frames.append((o_img, look, other))
        if thumb and item.get("motion"):
            m_rel = media_path(item["motion"], ARCHIVE_FOLDER)
            if exists(m_rel):
                w, h = media_size(rel) or ARCHIVE_BOXES[0]
                cm_rel = detail("cellMotion") if c_rel else None
                thumb += (f'<video class="tile-motion" src="{url_for(cm_rel or m_rel)}" muted loop '
                          'playsinline preload="metadata" aria-hidden="true" tabindex="-1">'
                          '</video>')
                large = (f'          <template><video src="{url_for(m_rel)}" width="{w}" '
                         f'height="{h}" muted loop playsinline aria-label="{esc(alt)}">'
                         f'</video></template>\n')
            else:
                self.missing_media.add(m_rel)
        texts = [self.archive_text(item, 0 if frames else None)]
        if frames:
            thumb = thumb.replace("<img ", '<img data-frame="0" ', 1)
            for k, (o_img, look, other) in enumerate(frames, 1):
                thumb += o_img.replace("<img ", f'<img data-frame="{k}" style="{look}" ', 1)
                texts.append(self.archive_text(other, k))
        classes = [name for name, on in (("is-wide-phone", wide[0]), ("is-wide-desktop", wide[1]),
                                         ("row-end-phone", ends[0]), ("row-end-desktop", ends[1]))
                   if on]
        if frames:
            classes += ["archive-frames", f"frames-{len(frames) + 1}"]
        cls = f' class="{" ".join(classes)}"' if classes else ""
        style = f"--row-phone: {cell[0]:.4g}; --row-desktop: {cell[1]:.4g}"
        if item.get("focus"):
            style += f'; --focus: {esc(item["focus"])}'
        if item.get("fit"):
            style += f'; --fit: {esc(item["fit"])}'
        if item.get("background"):
            style += f'; --backdrop: {esc(item["background"])}'
        if frames:
            style += f"; --frames: {len(frames) + 1}; --frame-time: {CYCLE_SECONDS}s"
        return (f'      <li{cls} style="{style}">\n'
                f'        <a class="archive-tile" href="{href}" data-item aria-haspopup="dialog">\n'
                f'          <span class="archive-media">{thumb}</span>\n'
                f'          <span class="visually-hidden">Image {number:03d}</span>\n'
                f'        </a>\n'
                + "".join(texts) +
                f'{large}'
                f'      </li>')

    @staticmethod
    def archive_text(item, frame=None):
        """An Archive image's caption for the lightbox: its caption ("Image 003", for screen
        readers only, until it has one) and its date and link; frame: its place in a cell's
        turns (grid_cell), or None."""
        caption = inline(item.get("caption") or "")
        name_cls = "archive-name" if caption else "archive-name visually-hidden"
        caption = caption or f"Image {esc(item['id'])}"  # names the lightbox for screen readers
        # Its "credit" (how it was made: "Midjourney") after its date, before a link, on the
        # caption's one line: "2026 · Midjourney" (since 2026-12-14, the user's ask; "Made with
        # Midjourney" on a line of its own under the caption before).
        meta = " · ".join(x for x in (inline(item.get("date") or ""),
                                      inline(item.get("credit") or ""), archive_link(item)) if x)
        at = "" if frame is None else f' data-frame="{frame}"'
        # Its "story" (since 2026-12-10, the user's ask: a few lines on each image when it's
        # clicked, so a recruiter gets to know them), under the caption line in the lightbox.
        # Off with ARCHIVE_STORIES False (2026-12-14).
        story = inline(item.get("story") or "") if ARCHIVE_STORIES else ""
        story = (f' <span class="archive-story" data-lightbox-story>{story}</span>'
                 if story else "")
        return (f'        <p class="archive-text"{at}><span class="{name_cls}" data-lightbox-name>'
                f'{caption}</span> <span class="archive-date" data-lightbox-meta>{meta}</span>'
                f'{story}</p>\n')

    def archive_map(self):
        """Archive as one map (ARCHIVE_MAP, since 2026-11-24, the user's asks: images rather
        than words, one map rather than a list; that evening closer together, more joined and
        in time's order; that night free, their interests across fields and their eye, not
        sorted into scales). Every image in archive.json on one sheet, in its own shape (from
        the file, or the gray box's until it exists), oldest first (archive_in_time), big and
        small, left and right, overlapping a little (map_layout), and one dashed thread through
        them in that order, pin to pin, a small square where it meets each at a top corner and
        its number beside it, 01, 02, with its date when it has one. Its caption is the
        lightbox's, with its date ("Image 003" until it has one). Drawn twice, from 768px
        wide and on phones tall; the CSS takes one. With ARCHIVE_MAP_GROUPS (since
        2026-11-25) not in time's order but by field and project (archive_in_groups): an
        image's "scale" and "project" set its place, and the thread runs through the groups;
        without it, an image's "scale" isn't used here."""
        if ARCHIVE_MAP_GROUPS:
            items, groups = map(list, zip(*self.archive_in_groups())) if self.archive else ([], [])
        else:
            items, groups = self.archive_in_time(), None
        boxes = []
        for n, item in enumerate(items):
            box = ARCHIVE_BOXES[n % len(ARCHIVE_BOXES)]
            rel = media_path(item["src"], ARCHIVE_FOLDER)
            real = os.path.exists(os.path.join(ROOT, rel)) and media_size(rel)
            boxes.append((box, real or box))
        ratios = [w / h for _, (w, h) in boxes]
        wide, tall = self.map_layout(ratios, "wide", groups), self.map_layout(ratios, "tall", groups)

        def lines(lay):
            pins = lay["pins"]
            out = [f'<line x1="{a[0]}%" y1="{a[1]}%" x2="{b[0]}%" y2="{b[1]}%"/>'
                   for a, b in zip(pins, pins[1:])]
            out += [f'<rect x="{x}%" y="{y}%" width="5" height="5" '
                    f'transform="translate(-2.5 -2.5)"/>' for x, y, _ in pins]
            return "".join(out)

        pieces = []
        for n, item in enumerate(items):
            box, (w, h) = boxes[n]
            number, index = esc(item["id"]), f"{n + 1:02d}"
            rel = media_path(item["src"], ARCHIVE_FOLDER)
            alt, title = item.get("alt") or "", f"Archive {item['id']}"
            thumb = self.tile_image(rel, "archive", title, "eager" if n < 3 else "lazy",
                                    alt=alt, sizes=MAP_SIZES)
            if thumb:
                href, large = url_for(rel), ""
            else:
                href = url_for(placeholder_rel(rel))
                large = (f'          <template>'
                         f'{self.img(rel, alt, "archive", title, "eager", decorative=True, box=box)}'
                         f'</template>\n')
            date = inline(item.get("date") or "")
            meta = " · ".join(x for x in (date, archive_link(item, hidden=True)) if x)
            caption = inline(item.get("caption") or "") or f"Image {number}"
            (x, y, wd), (tx, ty, tw) = wide["pieces"][n], tall["pieces"][n]
            (px, py_, side), (tpx, tpy, tside) = wide["pins"][n], tall["pins"][n]
            when = f' <span class="map-when">{date}</span>' if date else ""
            pieces.append(
                f'        <li class="map-piece">\n'
                f'          <a class="map-fig" href="{href}" style="--r: {w} / {h}; --x: {x}%; '
                f'--y: {y}%; --w: {wd}%; --tx: {tx}%; --ty: {ty}%; --tw: {tw}%" data-item '
                f'aria-haspopup="dialog">\n'
                f'            <span class="archive-media">{thumb}</span>\n'
                f'            <span class="visually-hidden">Image {number}</span>\n'
                f'          </a>\n'
                f'          <span class="map-pin is-{side} is-t{tside}" style="--x: {px}%; '
                f'--y: {py_}%; --tx: {tpx}%; --ty: {tpy}%" aria-hidden="true">{index}{when}</span>\n'
                f'          <p class="visually-hidden"><span data-lightbox-name>{caption}</span> '
                f'<span data-lightbox-meta>{meta}</span></p>\n'
                f'{large}'
                f'        </li>')
        return ('    <div class="atlas">\n'
                f'      <div class="map" style="--ratio: {wide["ratio"]}; '
                f'--tall-ratio: {tall["ratio"]}">\n'
                '        <svg class="map-lines" aria-hidden="true" focusable="false">'
                f'<g class="is-wide">{lines(wide)}</g><g class="is-tall">{lines(tall)}</g>'
                '</svg>\n'
                '        <ol class="map-pieces">\n' + "\n".join(pieces) + '\n        </ol>\n'
                '      </div>\n'
                '    </div>\n')

    def build_archive(self):
        """Every image in content/archive.json, in the file's order, left to right and down, edge
        to edge (since 2026-11-13, after gougoucore.com's Lab), so main has no .wrap here. Each
        opens the lightbox."""
        s = self.site
        lightbox = render("lightbox.html") if self.archive else ""
        plan = (self.archive_grid() if ARCHIVE_GRID
                else self.archive_board() if ARCHIVE_MAP and ARCHIVE_MAP_GROUPS and ARCHIVE_MAP_BOARD
                else self.archive_map() if ARCHIVE_MAP
                else self.archive_sequence() if ARCHIVE_SEQUENCE
                else self.archive_binder() if ARCHIVE_BINDER
                else self.archive_plan() if ARCHIVE_PLAN else None)
        if plan is not None:
            text = (s.get("archive") or {}).get("statement")
            head = ""
            if text:  # in Work's sentence's style and place, sized to fill its two lines
                text = EMPHASIS_RE.sub(r"<em>\1</em>", inline(text))
                head = (f'    <div class="work-head wrap">\n'
                        f'      <p class="work-statement">{text}</p>\n    </div>\n')
            content = render("archive-plan.html", head=head, plan=plan, lightbox=lightbox)
        else:
            first = archive_first_screen(len(self.archive))
            tiles = "\n".join(self.archive_tile(item, ARCHIVE_BOXES[i % len(ARCHIVE_BOXES)],
                                                "eager" if i in first else "lazy")
                              for i, item in enumerate(self.archive))
            content = render("archive.html", tiles=tiles, lightbox=lightbox,
                             axes=self.axes("    "))
        self.page("archive/index.html", "archive", "/archive/", f"Archive — {s['name']}",
                  s["description"], content, "page-archive", current="archive",
                  image=self.og_image())

    def visit_link(self, p):
        """A project with its own site (meta.link) asks you in, in the body text under its
        statement: "Visit typelab.ink", with the new-tab arrow (since 2026-11-05). The only place
        it shows: until 2026-11-06 the metadata row listed it too, as "Link", and twice read as
        a repeat."""
        lk = (p.get("meta") or {}).get("link")
        if not (lk and lk.get("url")):
            return ""
        url, label = esc(lk["url"]), esc(lk.get("label") or lk["url"])
        return f'<p class="project-visit">{link(url, "Visit " + label, cls="text-link")}</p>'

    def cover_hero(self, p, folder):
        """A page's first screen's picture (PROJECT_COVER; style.css's .cover-media): its "hero",
        from the window's edge to its edge, as tall as the window leaves under the header and
        over the title's bar. "type": "stage", its "loops" on black (stage_loops), as on its Work
        tile; "image", its "src" cut to the box round "focus" ("50% 40%", the point kept in
        view); "images", its "images" (each a "src", "alt" and "focus"), one band over another, a
        1px line between; "video", a video as a block's (an "autoplay" one plays on repeat). A
        locked page shows it too: it's the Work tile's, not the work."""
        hero = p.get("hero")
        if not hero:
            return ""
        where = f"content/projects.json ({p['slug']}): \"hero\""
        kind = hero.get("type")

        def one(i, sizes="100vw"):
            if i.get("focus") and not TILE_POINT_RE.match(str(i["focus"])):
                raise BuildError(f'{where}: "focus" should be two percentages, like "50% 40%".')
            img = self.img(media_path(need(i, "src", where), folder), i.get("alt"), "wide",
                           p["title"], "high", sizes=sizes)
            if i.get("focus"):
                img = img.replace("<img ", f'<img style="object-position: {i["focus"]}" ', 1)
            return img
        if kind == "stage":
            return (f'        <div class="cover-media is-stage {self.stage_room(hero)}">'
                    f'{self.stage(hero, folder, where)}</div>\n')
        if kind == "image":
            return f'        <div class="cover-media">{one(hero)}</div>\n'
        if kind == "images":
            imgs = "".join(one(i) for i in need(hero, "images", where))
            return f'        <div class="cover-media is-stack">{imgs}</div>\n'
        if kind == "video":
            return (f'        <div class="cover-media">'
                    f'{self.video(hero, folder, p["title"], "high", where)}</div>\n')
        raise BuildError(f'{where}: "type" should be "stage", "image", "images" or "video".')

    def cover_facts(self, p):
        """A page's facts under its statement (PROJECT_COVER): Role and Team one to a line, its
        milestones when it has them (the timeline itself is in the title's bar), and its own
        site, if it has one, "typelab.ink" with the new-tab arrow. Labels in the label style,
        values in the text face, as the title block had them."""
        cells = [("Role", self.sheet_list(p.get("roles"))),
                 ("Team", self.sheet_list(p.get("team"), people=True))]
        if len(p.get("milestones") or []) > 1:
            cells.append(("Timeline", self.timeline(p)))
        lk = (p.get("meta") or {}).get("link")
        if lk and lk.get("url"):
            cells.append(("Site", link(esc(lk["url"]), esc(lk.get("label") or lk["url"]))))
        return "\n".join(f"          <div><dt>{k}</dt><dd>{v}</dd></div>" for k, v in cells)

    def project_cover(self, p, prev_p, next_p):
        """A project's page opening on its work (PROJECT_COVER): its "hero" (cover_hero) and the
        title's bar on the first screen; its "statement", "intro" and facts (cover_facts); its
        blocks, each laid out as its kind and keys ask (beat, row_classes); Previous / Next."""
        folder = f"assets/images/{p['slug']}"
        locked = p.get("locked") is True
        self.cover_page, self.sheet, self.section_no = True, None, 0
        self.sheets_page = p.get("sheets") is True
        blocks = self.lock_section(p) if locked else self.sections(p.get("blocks") or [], p, folder)
        self.cover_page = self.sheets_page = False
        when = [t for t in (p.get("type"), p.get("timeline")) if t]
        intro = p.get("intro")
        if intro is not None and not isinstance(intro, str):
            raise BuildError(f'content/projects.json ({p["slug"]}): "intro" should be text.')
        statement = p.get("statement")
        # "sheets": true (since 2026-12-11, TypeLab's, the user's ask after laying the page out
        # in Figma: "각 섹션으로 넘어갈때, 그 섹션이 화면에 fit 하게 스티키하게 배치되도록"): the
        # page's parts as a stack of sheets, each a window tall under the header, staying put as
        # the next is laid over it: first the hero with the title's bar under it, and with the
        # scroll the bar, the intro and the facts coming up over the hero on one sheet of paper,
        # the hero held (since later that night, from the user's Figma mock: "이 설명 부분은 첫
        # 화면 위에 오버랩핑되는 연출로 해줘"; the bar on it since 2026-12-12, "다시 이렇게 하단에
        # 제목이 보이는 버전으로 해줘", the intro one sentence, "이 설명 문장을 ... 이 부분과
        # 합쳐줘"); the statement left off it, as in the mock; then each block (style.css's
        # .is-sheets; main.js sets --sheet-top). Otherwise the title's bar under the hero on the
        # first screen.
        # Every project's page laid out as TypeLab's since 2026-12-13 (the user's ask, once
        # TypeLab's was done: "Typelab처럼 다른 프로젝트 페이지들도 페이지 형식, 레이아웃, 디자인을
        # 따라 적용해줘"): "sheets": true on each, a locked one's too (its On request a note,
        # lock_section). With no "intro", its "statement" says what it is in the intro's place,
        # in the text face: the sheet's paper shows no statement of its own.
        sheets = p.get("sheets") is True
        if sheets and not intro and statement:
            intro = statement
        return render(
            "project-sheets.html" if sheets else "project-cover.html",
            hero=self.cover_hero(p, folder),
            title=inline(p["title"]),
            chars=len(p["title"]),  # its length, so a long title is set smaller (style.css)
            kind="".join(f"<span>{inline(t)}</span>" for t in when),
            statement=(f'<p class="project-statement">{inline(statement)}</p>'
                       if statement else ""),
            intro=f'<p class="project-intro-text">{inline(intro)}</p>' if intro else "",
            facts=self.cover_facts(p),
            blocks=blocks,
            prev_url=self.page_url(prev_p),
            prev_title=inline(prev_p["title"]),
            prev_name=self.nav_name(prev_p, "prev"),
            next_url=self.page_url(next_p),
            next_title=inline(next_p["title"]),
            next_name=self.nav_name(next_p, "next"),
            lightbox=render("lightbox.html")
            if locked or any(b.get("type") == "chapters" for b in p.get("blocks") or [])
            else "",
        )

    @staticmethod
    def nav_name(p, side):
        """A title for Previous / Next on a page opening on its work (PROJECT_COVER): its first
        word ("prev") or its last ("next") in a box of its own, kept on one line with the arrow
        style.css draws at that end (.project-nav-end), so a title on two lines never leaves its
        arrow alone on a third."""
        words = str(p["title"]).split(" ")
        if side == "prev":
            first, rest = words[0], " ".join(words[1:])
            return (f'<span class="project-nav-end">{inline(first)}</span>'
                    + (f" {inline(rest)}" if rest else ""))
        head, last = " ".join(words[:-1]), words[-1]
        return ((f"{inline(head)} " if head else "")
                + f'<span class="project-nav-end">{inline(last)}</span>')

    def build_project(self, p, prev_p, next_p):
        folder = f"assets/images/{p['slug']}"
        if PROJECT_COVER:
            s = self.site
            self.page(f"work/{p['slug']}/index.html", p["slug"], f"/work/{p['slug']}/",
                      f"{p['title']} — {s['name']}",
                      f"{p['oneLiner']}. A project by {s['name']}, {s['role']}.",
                      self.project_cover(p, prev_p, next_p), "page-project is-cover",
                      current="project", image=self.og_image(p))
            return
        statement = p.get("statement")
        sheet = SHEET_PROJECTS is True or p["slug"] in (SHEET_PROJECTS or ())

        def no(q):  # a sheet's number, its Work number: " · 004" after Previous / Next
            return f" · {self.items.index(q) + 1:03d}" if sheet else ""

        self.sheet = f"{self.items.index(p) + 1:03d}" if sheet else None
        self.section_no = 0
        locked = p.get("locked") is True  # its hero and sections sealed (LOCK_FOLDER)
        blocks = self.lock_section(p) if locked else self.sections(p.get("blocks") or [], p, folder)
        meta = self.sheet_meta(p) if sheet else self.meta_rows(p)
        self.sheet = None
        content = render(
            "project.html",
            title=inline(p["title"]),
            meta=meta,
            statement=(f'<p class="project-statement">{inline(statement)}</p>'
                       if statement else ""),
            visit=self.visit_link(p),
            hero=("        " + self.block(p["hero"], p, folder, hero=True))
            if p.get("hero") and not locked else "",
            blocks=blocks,
            prev_url=self.page_url(prev_p),
            prev_title=inline(prev_p["title"]),
            prev_no=no(prev_p),
            next_url=self.page_url(next_p),
            next_title=inline(next_p["title"]),
            next_no=no(next_p),
            # a deck's slides open in it (chapters_block); a locked page may have one, sealed
            lightbox=render("lightbox.html")
            if locked or any(b.get("type") == "chapters" for b in p.get("blocks") or [])
            else "",
        )
        s = self.site
        self.page(f"work/{p['slug']}/index.html", p["slug"], f"/work/{p['slug']}/",
                  f"{p['title']} — {s['name']}",
                  f"{p['oneLiner']}. A project by {s['name']}, {s['role']}.",
                  content, "page-project is-sheet" if sheet else "page-project",
                  current="project", image=self.og_image(p))

    def collection_opener(self, p):
        """Over a Work item's page of works, its Work tile moving, or nothing (an item with no
        "motion"): since 2026-11-28, the user's ask ("work 페이지 editorial 의 대표 이미지인 책이
        넘어가는 gif 를 프로젝트 페이지에도 넣어줘"), Editorial Collection's book lying open, a
        spread at a time. The tile's own loop and stills ("motion" and "detail"), in its shape,
        under the same grade (.work-media), on a band of the stage's black edge to edge, as tall
        as fits the window under the header, so the whole book shows on the first screen; the
        still halves with reduced motion. Decorative, as on Work: the works under it carry the
        words.
        An item's "opener", if given, in place of its tile's: its own "motion", "detail" and
        "grade", as the item's keys (since 2026-11-30, the user's ask: "이전에 만들어두었던
        editorial 대표 이미지 책 넘기는 비주얼을 editorial 페이지에서 보여줘. 지금의 대표이미지는
        유지": Editorial Collection's page opens on its book again, its spreads turning, while
        Work's tile keeps its posters on their wall)."""
        if p.get("opener"):
            p = {**p, "grade": None, **p["opener"]}
        motion = self.tile_motion(p, PIECE_FOLDER)
        if not motion:
            return ""
        stills = [media_path(d["src"], PIECE_FOLDER)
                  for d in self.tile_details(p) if d.get("src")][:2]
        imgs = [self.tile_image(rel, "piece", p["title"], "eager",
                                sizes="50vw" if len(stills) > 1 else "100vw") for rel in stills]
        grade = self.grade_attr(p)
        if len(imgs) > 1:
            media = f'<span class="work-media" data-pair{grade}>' + "".join(
                f"<span>{img}</span>" for img in imgs)
        else:
            media = f'<span class="work-media"{grade}>' + "".join(imgs)
        return (f'      <div class="collection-opener"{grade}>\n'
                f'        {media}{motion}</span>\n'
                f'      </div>\n')

    def build_collection(self, p, prev_p, next_p):
        """The page of a Work item's many works, at /work/<its "page">/ (since 2026-11-28, the
        user's ask, with a screenshot of gougoucore.com/4/: "editorial 을 클릭하면 이렇게 여러
        작업물을 보여줄 수 있는 레이아웃으로 바꿔줘"): its "gallery" on Archive's grid
        (archive_grid), edge to edge right under the header, 2 across on phones and 3 from
        768px, a 1px line where two meet, each work filling its cell at Work's tiles' 18:25
        (cropped round its "focus", or whole with "fit": "contain" on its "background"; "wide"
        spans two columns, as on Archive) and opening the lightbox, where it shows whole with its
        "caption" and the item's 'Type · Year'. Under the grid the item's bar, as its tile has on
        Work: its number, its title (the page's heading) and 'Type · Year'; then Previous /
        Next, as on a project's page. No other words: the works speak for it. A work's "motion",
        "cell" and "cellMotion" (since 2026-12-04, the user's ask: Archive 005's loop moved here)
        are as an Archive image's (grid_cell): its loop plays in its cell while on screen, the
        still alone with reduced motion; "cell", a detail of the work in the cell's shape, and
        "cellMotion", the same detail of its loop, show in the cell, and the lightbox opens the
        whole loop.
        A work's "after" (since 2026-12-14, the user's ask, with a screenshot of the page's rows
        of works one under another: "에디토리얼 페이지 세줄의 이미지 섹션이 여백없이 나란히 나와
        답답해보여. 줄 사이사이 내 브랜딩에 대한 철학을 설명하는 섹션을 넣어서 좀 더
        여유롭게 해줘"): words under its row, a "label" and its "body" (or a list of them), as a
        project's notes (notes_block, TypeLab's Design decisions), with the page's white between
        parts over and under them; the works after it start a grid of their own, its rows placed
        afresh, so a row is never cut by the words. The lightbox still steps through every work
        on the page, in order. The item's "intro" (the same day, the user's ask, with a
        screenshot of the white between the title's bar and the first row: "이 부분에도
        추가해줘"), the same, over the first row."""
        gallery = p["gallery"]
        def detail(g, key):
            """The file a work's "cell" or "cellMotion" names, if it's there."""
            if not g.get(key):
                return None
            d_rel = media_path(g[key], PIECE_FOLDER)
            if exists(d_rel):
                return d_rel
            self.missing_media.add(d_rel)
            return None
        rels = [media_path(g["src"], PIECE_FOLDER) for g in gallery]
        boxes = [(exists(rel) and media_size(rel)) or PLACEHOLDER_SIZES["piece"] for rel in rels]
        # the works in runs, each run ending on a work with words "after" it (or the last one),
        # each run its own grid, its rows placed from its first work
        runs, start = [], 0
        for k, g in enumerate(gallery):
            if g.get("after") or k == len(gallery) - 1:
                runs.append(range(start, k + 1))
                start = k + 1
        p_wide, p_ends, p_cell, d_wide, d_ends, d_cell, rests = [], [], [], [], [], [], []
        for run in runs:
            (pw, pe, pc, pr), (dw, de, dc, dr) = (
                self.placed_rows([boxes[k] for k in run], [gallery[k].get("wide") for k in run],
                                 cols, COLLECTION_FILL_LAST_ROW, COLLECTION_WIDE_WRAPS)
                for cols in COLLECTION_GRID_COLS)
            for whole, part in ((p_wide, pw), (p_ends, pe), (p_cell, pc),
                                (d_wide, dw), (d_ends, de), (d_cell, dc)):
                whole.extend(part)
            rests.append((pr, dr))
        meta, title = self.piece_meta(p), p["title"]
        cells = []
        for n, (g, rel) in enumerate(zip(gallery, rels)):
            alt, caption = g.get("alt"), inline(g.get("caption") or title)
            c_rel = detail(g, "cell") if exists(rel) else None
            shown = c_rel or rel
            sizes = cell_sizes((p_wide[n], d_wide[n]), COLLECTION_GRID_COLS,
                               exists(shown) and media_size(shown), (p_cell[n], d_cell[n]),
                               g.get("fit"))
            thumb = self.tile_image(shown, "piece", title,
                                    "eager" if n < COLLECTION_GRID_COLS[-1] else "lazy",
                                    alt=alt, sizes=sizes)
            if thumb and c_rel:
                w, h = media_size(rel)
                thumb = thumb.replace("<img ", f'<img data-full="{url_for(rel)}" '
                                               f'data-full-width="{w}" data-full-height="{h}" ', 1)
            large = ""
            if thumb:
                href = url_for(rel)
            else:
                href = url_for(placeholder_rel(rel))
                large = (f'          <template>{self.img(rel, alt, "piece", title, "eager")}'
                         f'</template>\n')
            if thumb and g.get("motion"):
                m_rel = media_path(g["motion"], PIECE_FOLDER)
                if exists(m_rel):
                    w, h = media_size(rel)
                    cm_rel = detail(g, "cellMotion") if c_rel else None
                    thumb += (f'<video class="tile-motion" src="{url_for(cm_rel or m_rel)}" muted '
                              'loop playsinline preload="metadata" aria-hidden="true" '
                              'tabindex="-1"></video>')
                    large = (f'          <template><video src="{url_for(m_rel)}" width="{w}" '
                             f'height="{h}" muted loop playsinline aria-label="{esc(alt or "")}">'
                             f'</video></template>\n')
                else:
                    self.missing_media.add(m_rel)
            classes = [name for name, on in (
                ("is-wide-phone", p_wide[n]), ("is-wide-desktop", d_wide[n]),
                ("row-end-phone", p_ends[n]), ("row-end-desktop", d_ends[n])) if on]
            cls = f' class="{" ".join(classes)}"' if classes else ""
            style = f"--row-phone: {p_cell[n]:.4g}; --row-desktop: {d_cell[n]:.4g}"
            for key, var in (("focus", "--focus"), ("fit", "--fit"), ("background", "--backdrop")):
                if g.get(key):
                    style += f"; {var}: {esc(g[key])}"
            cells.append(
                f'        <li{cls} style="{style}">\n'
                f'          <a class="archive-tile" href="{href}" data-item aria-haspopup="dialog">\n'
                f'            <span class="archive-media">{thumb}</span>\n'
                f'            <span class="visually-hidden">{caption}</span>\n'
                f'          </a>\n'
                f'          <p class="archive-text"><span class="archive-name" data-lightbox-name>'
                f'{caption}</span> <span class="archive-date" data-lightbox-meta>{meta}</span></p>\n'
                f'{large}'
                f'        </li>')
        grid = ""
        if p.get("intro"):
            intro = p["intro"] if isinstance(p["intro"], list) else [p["intro"]]
            grid += "      " + self.notes_block(
                {"items": intro}, f'content/projects.json ({p["title"]}), "intro"') + "\n"
        for run, (p_rest, d_rest) in zip(runs, rests):
            rest = "".join(f" rest-{name}-{k}" for name, k in (("phone", p_rest),
                                                               ("desktop", d_rest)) if k)
            grid += (f'      <ol class="archive-grid is-flow is-collection{rest}" '
                     f'style="{grid_cols(COLLECTION_GRID_COLS)}">\n'
                     + "\n".join(cells[k] for k in run) + "\n      </ol>\n")
            after = gallery[run[-1]].get("after")
            if after:
                where = f'content/projects.json ({p["title"]}), "after" its work "{gallery[run[-1]]["src"]}"'
                grid += ("      " + self.notes_block(
                    {"items": after if isinstance(after, list) else [after]}, where) + "\n")
        # with PROJECT_COVER (since 2026-12-10) its first screen as a project page's: its opener
        # over the title's bar (title large, type over year), the bar under the grid gone; with
        # "sheets": true (since 2026-12-13, every project's page as TypeLab's) as TypeLab's: the
        # opener filling the window, the title's paper rising over its foot, the works' names in
        # a bar under each, as TypeLab's features' (style.css)
        sheets = PROJECT_COVER and p.get("sheets") is True
        content = render(
            "collection-sheets.html" if sheets else
            "collection-cover.html" if PROJECT_COVER else "collection.html",
            number=f"{self.items.index(p) + 1:03d}",
            title=inline(title),
            type=meta,
            kind="".join(f"<span>{inline(str(p[k]))}</span>" for k in ("type", "year") if p.get(k)),
            chars=len(title),
            opener=self.collection_opener(p),
            grid=grid,
            prev_url=self.page_url(prev_p),
            prev_title=inline(prev_p["title"]),
            prev_name=self.nav_name(prev_p, "prev"),
            next_url=self.page_url(next_p),
            next_title=inline(next_p["title"]),
            next_name=self.nav_name(next_p, "next"),
            lightbox=render("lightbox.html"),
        )
        s = self.site
        og = next(((rel, g.get("alt")) for g, rel in zip(gallery, rels)
                   if rel.lower().endswith(OG_IMAGE_EXTS) and exists(rel)), None)
        about = " · ".join(str(p[k]) for k in ("type", "year") if p.get(k))
        self.page(f"work/{p['page']}/index.html", p["page"], self.page_url(p),
                  f"{title} — {s['name']}",
                  f"{title}{f' ({about})' if about else ''}: work by {s['name']}, {s['role']}.",
                  content, "page-collection is-cover" if PROJECT_COVER else "page-collection",
                  current="project", image=og or self.og_image())

    def lock_section(self, p):
        """A locked project's page under its facts (see LOCK_FOLDER): where its hero and
        sections go, a section in their style saying the work is shown on request, with a
        mailto link to ask for the password, and the password field (lock.js shows the field,
        and once the password opens the sealed files, puts the hero and sections in this
        section's place). Without JavaScript or Web Crypto, only the sentence and the link."""
        slug = p["slug"]
        where = f"content/projects.json ({slug})"
        sealed = f"{LOCK_FOLDER}/{slug}"
        if not exists(f"{sealed}/lock.json"):
            self.warnings.append(f"{where}: it's locked but not sealed yet, so nothing opens. "
                                 f"Run: python3 build.py lock {slug}")
        # a "stage" hero is its Work tile's loop, not the work, so it may stay public
        if (p.get("hero") or {}).get("type", "stage") != "stage" or p.get("blocks"):
            self.warnings.append(f'{where}: it\'s locked, but its "hero" and "blocks" are still '
                                 f"in the file, public. Move them to {PRIVATE_DIR}/{slug}/page.json.")
        email = self.site.get("email")
        ask = (f' <a href="mailto:{esc(email)}?subject={quote("Password for " + p["title"])}">'
               "Ask me for the password</a>." if email else "")
        form = ('<form class="lock-form" hidden>'
                '<label class="lock-label" for="lock-password">Password</label>'
                '<div class="lock-field">'
                '<input id="lock-password" name="password" type="password" '
                'autocomplete="current-password" autocapitalize="off" spellcheck="false" required>'
                '<button class="lock-open" type="submit">Open</button>'
                '</div>'
                '<p class="lock-status" role="status"></p>'
                '</form>')
        script = (f'        {flight_script()}\n'
                  f'        <script src="/assets/js/lock.js?v={file_version("assets/js/lock.js")}" '
                  'defer></script>')
        if self.sheets_page:
            # on a page laid out as TypeLab's (since 2026-12-13): a note, as its Challenge and
            # Process, "On request" as the label, the sentence and the field as its words
            return (f'        <section class="project-notes lock" data-lock="{url_for(sealed)}/" '
                    f'data-flight="{flight_src()}" aria-labelledby="lock-heading">'
                    '<div class="note"><h2 class="note-label" id="lock-heading">On request</h2>'
                    f'<div class="note-body"><p>I share this work on request.{ask}</p>{form}</div>'
                    '</div></section>\n' + script)
        # data-flight: the magpie's dots for the waiting screen while it opens (lock.js)
        return (f'        <section class="project-section lock" data-lock="{url_for(sealed)}/" '
                f'data-flight="{flight_src()}" aria-labelledby="lock-heading">\n'
                '          <div class="text-block">\n'
                '            <h2 class="section-heading is-title" id="lock-heading">'
                '<span>On request</span></h2>\n'
                '            <div class="text-body">\n'
                f'              <p>I share this work on request.{ask}</p>\n'
                '              <form class="lock-form" hidden>\n'
                '                <label class="lock-label" for="lock-password">Password</label>\n'
                '                <div class="lock-field">\n'
                '                  <input id="lock-password" name="password" type="password" '
                'autocomplete="current-password" autocapitalize="off" spellcheck="false" required>\n'
                '                  <button class="lock-open" type="submit">Open</button>\n'
                '                </div>\n'
                '                <p class="lock-status" role="status"></p>\n'
                '              </form>\n'
                '            </div>\n'
                '          </div>\n'
                '        </section>\n'
                f'        {flight_script()}\n'
                f'        <script src="/assets/js/lock.js?v={file_version("assets/js/lock.js")}" '
                'defer></script>')

    def about_statement(self, about):
        """About's text as one paragraph across the page, in the display style, as Work's
        sentence is (since 2026-11-13, after gougoucore.com/3/, whose About is one paragraph in
        capitals that opens with who she is in its display face): the first sentence
        ("headline") in the accent face, Kalnia, then the paragraphs running on after it in Inter
        Display. "headline" may be one string or a list of lines; the lines run on as one
        sentence, and it gets a full stop if it has none. Words in *asterisks* in the paragraphs
        are set in it too, as on Work. A headline with *asterisks* sets only those words in it,
        the rest in Inter Display (since 2026-11-14: the whole sentence in Kalnia ran heavy, two
        lines and more of it). No headline, and it starts with the paragraphs.
        (From 2026-11-12 the sentence and paragraphs sat apart, in the name style, beside an
        About label; from 2026-11-06 the sentence in the display style over the text; before
        that the sentence alone in the middle of the window.)"""
        lines = about.get("headline") or []
        if isinstance(lines, str):
            lines = [lines]
        if not isinstance(lines, list) or not all(isinstance(t, str) for t in lines):
            raise BuildError('content/site.json (about): "headline" should be a sentence, or a '
                             'list of its lines, like ["FIRST LINE", "SECOND LINE"].')
        headline = " ".join(t.strip() for t in lines if t.strip())
        if headline and headline[-1] not in ".!?":
            headline += "."
        if EMPHASIS_RE.search(headline):
            parts = [EMPHASIS_RE.sub(r"<em>\1</em>", inline(headline))]
        else:
            parts = [f"<em>{inline(headline)}</em>"] if headline else []
        parts += [EMPHASIS_RE.sub(r"<em>\1</em>", inline(t.strip()))
                  for t in about.get("paragraphs") or [] if t.strip()]
        if not parts:
            return ""
        return f'      <p class="about-statement">{" ".join(parts)}</p>'

    def about_portrait(self, about):
        """The user's portrait under the paragraph (ABOUT_PORTRAIT): about's "portrait" (a
        path, the opening's photo) with "portraitAlt". None, nothing."""
        rel = about.get("portrait") if ABOUT_PORTRAIT else None
        if not rel:
            return ""
        img = self.img(rel, about.get("portraitAlt") or "", "opening", "Portrait", loading="high")
        return f'      <figure class="about-portrait">{img}</figure>\n'

    @staticmethod
    def qa_answer(item):
        """A Q&A item's answer: each of its lines a paragraph."""
        lines = item["a"] if isinstance(item["a"], list) else [item["a"]]
        return "".join(f"<p>{inline(t.strip())}</p>" for t in lines if t.strip())

    def about_qa(self, about):
        """About's Q&A, under the paragraph, in the row Experience had (since 2026-11-14, the
        user's ask: a few questions that make a visitor curious, the answers from the user's
        own account of themselves): "qa" in content/site.json's "about", a list of
        {"q": "A question?", "a": "Its answer."}, where "a" may be a list of lines (each its own
        paragraph). Each question opens its answer when clicked (<details>, so it works without
        JavaScript and from the keyboard), and closes the one that was open (since 2026-11-14,
        the user's ask: one answer at a time; the details share a name, so the browser does
        it). [label](/work/slug/) in an answer links a project. An item with "open": true
        starts open (since 2026-11-26, the user's go-ahead: with every answer shut, the section
        was six lines alike, the user's story behind clicks; the first, the architect they
        wanted to be, open since).
        No "qa", no row."""
        items = about.get("qa") or []
        if not isinstance(items, list) or not all(
                isinstance(i, dict) and isinstance(i.get("q"), str)
                and isinstance(i.get("a"), (str, list)) for i in items):
            raise BuildError('content/site.json (about): "qa" should be a list like '
                             '[{"q": "A question?", "a": "Its answer."}]; "a" may be a list of '
                             'lines.')
        rows = []
        for item in items:
            opened = " open" if item.get("open") is True else ""
            rows.append(
                f'        <details class="qa-item" name="qa"{opened}>\n'
                f'          <summary class="qa-q">{inline(item["q"].strip())}</summary>\n'
                f'          <div class="qa-a">{self.qa_answer(item)}</div>\n'
                '        </details>')
        if not rows:
            return ""
        deep = ((self.read_mark(LOGO_MARK, "qa-deep-logo") if LOGO_MARK
                 else self.read_logo(FOOTER_LOGO, "qa-deep-logo")) if QA_LOGO else None)
        under = f'      <div class="qa-deep" aria-hidden="true">{deep}</div>\n' if deep else ""
        return (f'\n    <section class="about-list{" has-logo" if under else ""}" '
                'aria-labelledby="qa-heading">\n' + under +
                # Its label a detail callout since 2026-11-22 (the drawing system): Q over A.
                f'      <h2 id="qa-heading" class="about-label">{self.callout("Q", "A")}'
                '<span class="visually-hidden">Q&amp;A</span></h2>\n'
                '      <div class="qa">\n' + "\n".join(rows) + '\n      </div>\n'
                '    </section>\n')

    # About's scales as orbits (ABOUT_ORBITS, since 2026-11-23): the drawing's box, its middle,
    # the orbits' tilt, and for each scale, smallest first, its orbit's half-axes and where on it
    # its dot sits (degrees round the orbit from its right end, clockwise on screen). Spaced so
    # no two words meet, down to a 343px-wide drawing. A scale's "touches" sit along the top of
    # its orbit, from ORBIT_TOUCHES' first angle to its last, in order.
    ORBIT_BOX = (600, 370)
    ORBIT_MID = (300, 178)
    ORBIT_TILT = -9
    ORBIT_PATHS = ((78, 30, 212), (140, 55, 322), (204, 81, 148), (270, 108, 56))
    ORBIT_TOUCHES = (216, 334)

    def orbits(self, scales):
        """The scales as orbits round what they share (ABOUT_ORBITS, since 2026-11-23, the
        user's moodboard: an orbit diagram, a journal page's ellipses): one ellipse each, in
        1px lines, smallest in, tilted as an orbit seen at a slant; a dot on each, its axis
        bubble and name beside it (A OBJECT), a dotted line from the middle out to it; the
        middle a small circle and cross, and straight down from it, past the orbits,
        "center" from content/site.json's "scalesDrawing" (the user's own line: "How people
        actually live"), its "title" in the corner and its "legend" in the other: solid for the
        scales the user studied or worked in, dashed for one they only wanted.
        A scale with "unreached" (Space, architecture, the architect the user wanted to be as a
        kid: "I never became one.") is dashed, its dot open, those words beside it in the
        display face's italic, as a note in a journal; its "touches" ({"at", "what"}, in order)
        are where the user's life came near it anyway (the user's ask, 2026-11-23: show who
        they are, honestly): the first, where it began, an open mark, the rest a stretch of the
        orbit drawn solid, each with its words over it. Hovering a scale's cell in the list
        draws its orbit alone (style.css). For the eye only: the list beside it says the same
        in words."""
        if ABOUT_GLOBE:
            return self.globe(scales)
        drawing = self.site.get("scalesDrawing") or {}
        w, h = self.ORBIT_BOX
        mx, my = self.ORBIT_MID
        tilt = math.radians(self.ORBIT_TILT)
        if not scales or len(scales) > len(self.ORBIT_PATHS):
            return ""
        paths = self.ORBIT_PATHS[-len(scales):]

        def f(v):
            return f"{v:.1f}"

        def at(rx, ry, deg):
            a = math.radians(deg)
            x, y = rx * math.cos(a), ry * math.sin(a)
            return (mx + x * math.cos(tilt) - y * math.sin(tilt),
                    my + x * math.sin(tilt) + y * math.cos(tilt))

        def outward(rx, ry, deg):
            """The way out of the orbit at deg, as a unit step on screen."""
            a = math.radians(deg)
            nx, ny = math.cos(a) / rx, math.sin(a) / ry
            n = math.hypot(nx, ny)
            nx, ny = nx / n, ny / n
            return (nx * math.cos(tilt) - ny * math.sin(tilt),
                    nx * math.sin(tilt) + ny * math.cos(tilt))

        def pos(x, y):
            return f"left: {f(100 * x / w)}%; top: {f(100 * y / h)}%"

        shapes, words = [], []
        for i, (scale, (rx, ry, deg)) in enumerate(zip(scales, paths)):
            n = i + 1
            x, y = at(rx, ry, deg)
            unreached = scale.get("unreached")
            extra = []
            touches = scale.get("touches") or []
            lo, hi = self.ORBIT_TOUCHES
            for k, touch in enumerate(touches):
                need(touch, "at", f"content/site.json: scales[{i}].touches[{k}]")
                t = lo + (hi - lo) * k / max(len(touches) - 1, 1)
                tx, ty = at(rx, ry, t)
                if k == 0:
                    extra.append(f'<circle class="orbit-start" cx="{f(tx)}" cy="{f(ty)}" r="3.5"/>')
                else:
                    pts = [at(rx, ry, t + d) for d in range(-9, 10, 3)]
                    d = "M" + "L".join(f"{f(px)} {f(py)}" for px, py in pts)
                    extra.append(f'<path class="orbit-touch" d="{d}"/>')
                ox, oy = outward(rx, ry, t)
                side = ("is-top" if oy < -0.35 else "is-left" if ox < 0 else "is-right")
                what = (f'<span class="orbit-touch-what">{inline(touch["what"])}</span>'
                        if touch.get("what") else "")
                words.append(
                    f'<span class="orbit-touch-label {side}" data-orbit="{n}" '
                    f'style="{pos(tx + ox * 12, ty + oy * 12)}">'
                    f'<span class="orbit-touch-at">{inline(touch["at"])}</span>{what}</span>')
            shapes.append(
                f'<g class="orbit{" is-dashed" if unreached else ""}" data-orbit="{n}">'
                f'<ellipse cx="{mx}" cy="{my}" rx="{rx}" ry="{ry}" '
                f'transform="rotate({self.ORBIT_TILT} {mx} {my})"/>'
                f'<path class="orbit-ray" d="M{mx} {my}L{f(x)} {f(y)}"/>'
                f'{"".join(extra)}'
                f'<circle class="orbit-dot" cx="{f(x)}" cy="{f(y)}" r="4"/></g>')
            side = "is-left" if x < mx else "is-right"
            words.append(
                f'<span class="orbit-label {side}" data-orbit="{n}" style="{pos(x, y)}">'
                f'<span class="bubble">{AXIS_LETTERS[i]}</span>'
                f'<span class="orbit-name">{inline(scale["name"])}</span></span>')
            if unreached:
                words.append(f'<span class="orbit-note {side}" data-orbit="{n}" '
                             f'style="{pos(x, y)}">{inline(unreached)}</span>')
        foot = my + self.ORBIT_PATHS[-1][1] + 34
        middle = (f'<g class="orbit-middle"><circle cx="{mx}" cy="{my}" r="7"/>'
                  f'<path d="M{mx - 12} {my}h24M{mx} {my - 12}v24"/>'
                  f'<path class="orbit-ray" d="M{mx} {my + 12}V{f(foot)}"/></g>')
        title, key, center = self.orbits_words(scales, h, foot)
        return ('      <div class="orbits" aria-hidden="true">\n'
                f'{title}{key}'
                f'        <div class="orbits-figure" style="aspect-ratio: {w} / {h}">'
                f'<svg viewBox="0 0 {w} {h}" focusable="false">{"".join(shapes)}{middle}</svg>'
                f'{"".join(words)}{center}</div>\n'
                '      </div>\n')

    def orbits_words(self, scales, h, foot):
        """The orbits' drawing's title, its legend, and the words under its middle, from
        content/site.json's "scalesDrawing" (see orbits); foot is where the line down from the
        middle ends, in a drawing h high."""
        drawing = self.site.get("scalesDrawing") or {}
        center = (f'<span class="orbit-center" style="top: {100 * (foot + 8) / h:.1f}%">'
                  f'{inline(drawing["center"])}</span>') if drawing.get("center") else ""
        title = (f'        <span class="orbits-title">{inline(drawing["title"])}</span>\n'
                 if drawing.get("title") else "")
        legend = drawing.get("legend") or []
        key = ""
        if len(legend) == 2 and any(s.get("unreached") for s in scales):
            key = ('        <span class="orbits-legend">'
                   f'<span class="is-solid">{inline(legend[0])}</span>'
                   f'<span class="is-dashed">{inline(legend[1])}</span></span>\n')
        return title, key, center

    # About's scales as a globe that turns (ABOUT_GLOBE, since 2026-11-24): the drawing's box and
    # the globe's middle and radius in it. Where each orbit lies in 3D, where each thing sits on
    # it, and how the globe turns are in assets/js/globe.js, which draws them; it has room for
    # four orbits.
    # Bigger since 2026-11-25 (the user's ask): the globe 500 of the box's 640 across, where
    # it was 420 of 680.
    GLOBE_BOX = (640, 610)
    GLOBE_MID = (320, 284)
    GLOBE_R = 250

    def globe(self, scales):
        """The user as a designer, drawn as a globe that turns (ABOUT_GLOBE, since 2026-11-24,
        the user's ask, from an orbit diagram turning in 3D on their Pinterest; then, the same
        day: the drawing and its words one picture, simple, showing who they are as a designer
        rather than where they studied or worked): under it what their work is about ("How
        people actually live", "scalesDrawing" in content/site.json), and round its middle the
        scales they design at, an orbit each, smallest in, its dot with its name (OBJECT) in
        the label style, no bubble or box (the user's ask, the same day, after the example: easy
        to read and tidy), a dotted line out to it from the middle. Space, what they wanted to be as a
        kid, round the globe itself, its dot open (dashed until 2026-11-25, when the user asked
        for the example's shape: its great circles black lines). Object and Page lie on the
        globe's equator, Screen and Space tilt across it opposite ways (since 2026-11-25 each
        along a diagonal, as the example's two; globe.js says how). On it besides, the user's work
        going across the scales, a way each (globe_ways, since 2026-11-24 night: the drawing
        showed a taxonomy, not the user; their work going across the scales shows that they
        connect fields; and all of it heading one way, the user's ask the same night): Light
        Life from Object's dot to Screen's, the Clayco rebrand from Page's to Space's, each an
        arrow and its name, and, dashed, where they're going, Next, from Screen's to Space's.
        Since 2026-11-25 (the user's ask: those words didn't say who they are) the same drawing
        in the user's seven words: LIVING by the middle, OBJECT, BRANDING (Page's "aboutName"),
        DIGITAL (Screen's), SPACE, and the ways EXPERIENCE (Light Life) and AI (Clayco), each by
        its "word"; the way ahead unnamed. Nothing else: all the work, the places
        and the touches were on it for a few hours the same day, and made it hard to read.
        Over it, as a drawing's title, who it is: the user's name and role.
        Beside it (under it on narrow screens) its key (globe_key), what it means: the fields
        they come from, how they've connected them, and where they're going, each by the
        part of the drawing that draws it (the user's asks, the same day: the picture was good
        but said nothing; a visitor comes to About to learn who they are; then, that night,
        to feel their range, that they connect fields, and that they use AI in the process). A part of the key under the pointer, or clicked, lights its part of the
        drawing, and a name on the globe its line in the key (globe.js).
        Written here: the still parts (the globe's rim with a tick at each quarter, dotted
        axes through the middle, the middle's circle and cross, the line down to its words),
        each orbit's parts, empty, the names, and the key. assets/js/globe.js places and turns
        it all.
        The drawing is drawn only with JavaScript (style.css); the key is words, and is what
        shows without it."""
        w, h = self.GLOBE_BOX
        mx, my = self.GLOBE_MID
        r = self.GLOBE_R
        if not scales or len(scales) > 4:
            return ""
        backs, fronts, words = [], [], []
        for i, scale in enumerate(scales):
            n = i + 1
            unreached = scale.get("unreached")
            dashed = " is-dashed" if unreached else ""
            backs.append(f'<g class="orbit{dashed}" data-orbit="{n}">'
                         '<path class="orbit-line is-back"/></g>')
            fronts.append(f'<g class="orbit{dashed}" data-orbit="{n}"><path class="orbit-line"/>'
                          '<path class="orbit-ray"/><circle class="orbit-dot" r="3.5"/></g>')
            # On the globe the name alone, in the label style, as the example's are (the
            # user's ask, the same day: easy to read and tidy).
            words.append(f'<span class="orbit-label{dashed}" data-orbit="{n}">'
                         f'{inline(self.about_name(scale))}</span>')
        # Each work's way from one scale to another (globe_ways): its far part under the
        # globe's lines with the orbits' far halves, its near part over the orbits, with its
        # head and a dot for each year between, and its name in the label style. data-way is
        # its number, data-from and data-to its scales' orbits, data-stops where its years
        # fall along it.
        for way in self.globe_ways(scales):
            k = way["n"]
            nxt = " is-next" if way["next"] else ""  # where they're going: dashed
            times = " ".join(f"{t:.3f}" for t in way["times"])
            backs.append(f'<g class="globe-path{nxt}" data-way="{k}">'
                         '<path class="globe-path-line is-back"/></g>')
            stops = "".join('<circle class="globe-path-stop" r="2.5"/>' for _ in way["times"])
            fronts.append(f'<g class="globe-path{nxt}" data-way="{k}" data-from="{way["from"]}" '
                          f'data-to="{way["to"]}" data-stops="{times}">'
                          '<path class="globe-path-line"/>'
                          f'<path class="globe-path-head"/>{stops}</g>')
            if way["label"]:  # the way ahead has none since 2026-11-25 (was NEXT)
                words.append(f'<span class="orbit-label globe-path-label{nxt}" data-way="{k}" '
                             f'data-lit="{way["lit"]}">{inline(way["label"])}</span>')
        # What all of it goes round, by the middle ("middle" under "scalesDrawing": Living,
        # since 2026-11-25, the user's word), over and right of its cross; it lights the fields'
        # point of view (globe_key's "view").
        drawing = self.site.get("scalesDrawing") or {}
        if drawing.get("middle"):
            words.append(f'<span class="orbit-label is-middle" data-lit="view" '
                         f'style="left: {100 * mx / w:.2f}%; top: {100 * my / h:.2f}%">'
                         f'{inline(drawing["middle"])}</span>')
        foot = my + r + 30
        out = 24  # how far the axes run past the rim
        # The middle's circle and cross as the diagram's (since 2026-11-25, the user's ask: its
        # shape): the circle 0.036 of the globe across, the cross's arms 0.107 out to the sides
        # and 0.13 up and down, as far as the outer ring's far and near sides (7, 12 and 12
        # before).
        dot, arm, stem = round(r * 0.036), round(r * 0.107), round(r * 0.13)
        rim = (f'<circle class="globe-rim" cx="{mx}" cy="{my}" r="{r}"/>'
               f'<path class="globe-rim" d="M{mx} {my - r - 7}v14M{mx} {my + r - 7}v14'
               f'M{mx - r - 7} {my}h14M{mx + r - 7} {my}h14"/>'
               f'<path class="globe-axis" d="M{mx - r - out} {my}H{mx + r + out}'
               f'M{mx} {my - r - out}V{my - stem}"/>')
        middle = (f'<g class="orbit-middle"><circle cx="{mx}" cy="{my}" r="{dot}"/>'
                  f'<path d="M{mx - arm} {my}h{2 * arm}M{mx} {my - stem}v{2 * stem}"/>'
                  f'<path class="orbit-ray" d="M{mx} {my + stem}V{foot}"/></g>')
        _, _, center = self.orbits_words(scales, h, foot)  # no legend: the key says it
        site = self.site
        who = ", ".join(inline(site[k]) for k in ("name", "role") if site.get(k))
        title = f'        <h2 id="scales-heading" class="orbits-title">{who}</h2>\n'
        scrolly = " is-scrolly" if GLOBE_SCROLL else ""
        return (f'      <div class="orbits is-globe{scrolly}">\n'
                f'{title}'
                f'        <div class="orbits-figure is-globe" '
                f'style="aspect-ratio: {w} / {h}; --globe-w: {w}; --globe-h: {h}" '
                f'data-globe="{mx} {my} {r}" aria-hidden="true">'
                f'<svg viewBox="0 0 {w} {h}" focusable="false">'
                f'<g class="globe-back">{"".join(backs)}</g>'
                '<path class="globe-lines"/>'
                f'{rim}<g class="globe-front">{"".join(fronts)}</g>{middle}</svg>'
                f'{"".join(words)}{center}</div>\n'
                f'{self.globe_key(scales)}'
                '      </div>\n')

    def globe_ways(self, scales):
        """The user's work going across the scales, drawn on the globe, a way each (since
        2026-11-24 night: Light Life alone first, the user's go-ahead after a look at why
        About didn't show who they are, the globe drawing a taxonomy and the proof of
        "different scales, same subject" hidden in the Q&A; then, the user's ask the same
        night, for a visitor to feel that they connect fields: the Clayco rebrand too; then,
        the user's ask the same night, the many fields not scattered and where they're going
        clear: every way heads for Space, the dashed orbit, and the way ahead, dashed, from
        Screen to Space: digital meeting real spaces). Since 2026-11-25 each is named by the
        user's word for it (EXPERIENCE, Object to Digital; AI, Branding to Space; the way
        ahead, Digital to Space, unnamed; it was NEXT, and the first two LIGHT LIFE and
        CLAYCO). From "ways" under "scalesDrawing" in content/site.json, each with its
        "word", the scale it begins at ("from") and the one it goes to ("to"), by either of
        its names (Page or Branding), "next" on the way ahead, and, if it's to show its years
        on the way, "stops" (each "at" and "what"). One whose scales aren't on the globe is
        left out. A list of {"n": its number, from 1, "from", "to": its orbits' numbers,
        "times": where each stop between the first and last falls along it, 0 to 1, by its
        year, "label", "lit": what it lights (globe.js, data-focus: "w" and its number, and
        its two orbits), "item": its entry, "next": whether it's the way ahead}."""
        by_name = {}
        for i, sc in enumerate(scales):
            for name in (sc["name"], self.about_name(sc)):
                by_name[str(name).lower()] = i + 1
        ways = []
        for item in (self.site.get("scalesDrawing") or {}).get("ways") or []:
            ends = [by_name.get(str(item.get(k) or "").lower()) for k in ("from", "to")]
            if None in ends or ends[0] == ends[1]:
                continue
            a, b = ends
            stops = item.get("stops") or []
            years = []
            for stop in stops:
                m = re.search(r"\d{4}", str(stop.get("at") or ""))
                years.append(int(m.group()) if m else None)
            if len(stops) > 2 and None not in years and years[-1] > years[0]:
                times = [(y - years[0]) / (years[-1] - years[0]) for y in years[1:-1]]
            else:
                times = [i / (len(stops) - 1) for i in range(1, len(stops) - 1)]
            n = len(ways) + 1
            ways.append({"n": n, "from": a, "to": b, "times": times,
                         "label": item.get("word") or "", "lit": f"w{n} {a} {b}",
                         "item": item, "next": bool(item.get("next"))})
        return ways

    def globe_key(self, scales):
        """What the globe means, beside it (under it on narrow screens): each of its words
        said in plain words, in four groups, each headed by the question a visitor comes with
        (since 2026-11-25, the user's ask: the key, Fields, Connecting fields and Direction,
        each by a mark drawn as its part of the drawing is, was hard to understand: two sets
        of words to match up (BRANDING, Graphic design), a legend's labels to decode, a word,
        a line and a gray line to put together, and LIVING not in it at all). From "key"
        under "scalesDrawing" in content/site.json, a list of groups, each its "label" (At the
        center until the user's ask the same day, then How I see the world; What I
        design, How I connect them, Where I'm going), in the display face as
        typed, then its "rows": a line a word ("word", as on the globe, in the label style),
        the user's own line for it ("text", from their Q&A and paragraph), and, quieter, the
        work that shows it ("works": names, each a link to its page if it's a project with one:
        Light Life, TypeLab, Clack, NBCUniversal; Clayco has none) or a line of its own
        ("under"), after the line in the page, at the word's right in the box (style.css; since
        2026-11-25 evening, the user's ask: the key ruled as a shop's spec box, as Work's cards
        are; under the line before). Since later that evening (GLOBE_KEY_PROSE, the user's ask:
        cleaner, without the boxes) a group's lines are one paragraph, a sentence each, with
        no word or works beside them; a work named in a line can be a link in its text. (Space's line was "Architecture, what I wanted to be as a kid.
        I never became one." until the user's ask the same day; now where they're going.)
        data-lit names the parts of the drawing each lights (globe.js): the word's own part
        (the middle's word, "view"; a scale, its orbit's number; a way, "w", its number and
        its two orbits), and, on a line with "next", the way ahead too; a group lights all its
        lines'. A word not on the globe lights nothing. No "key", no key."""
        drawing = self.site.get("scalesDrawing") or {}
        groups = drawing.get("key") or []
        if not isinstance(groups, list) or not groups:
            return ""
        ways = self.globe_ways(scales)
        lits = {}
        if drawing.get("middle"):
            lits[str(drawing["middle"]).lower()] = ["view"]
        for i, sc in enumerate(scales):
            for name in (sc["name"], self.about_name(sc)):
                lits[str(name).lower()] = [str(i + 1)]
        for way in ways:
            if way["label"]:
                lits[str(way["label"]).lower()] = way["lit"].split()
        ahead = next((way for way in ways if way["next"]), None)
        pages = {str(p.get("title") or "").lower(): f"/work/{p['slug']}/" for p in self.projects}

        def work(name):
            href = pages.get(str(name).lower())
            return f'<a href="{esc(href)}">{inline(name)}</a>' if href else inline(name)

        parts = []
        for g, group in enumerate(groups):
            rows, group_lit = [], []
            for r, entry in enumerate(group.get("rows") or []):
                need(entry, "word", f"content/site.json: scalesDrawing.key[{g}].rows[{r}]")
                word = str(entry["word"])
                lit = list(lits.get(word.lower(), []))
                if entry.get("next") and ahead:
                    lit += ahead["lit"].split()
                lit = list(dict.fromkeys(lit))
                group_lit += lit
                at = f' data-lit="{" ".join(lit)}"' if lit else ""
                text = inline(entry.get("text") or "")
                if GLOBE_KEY_PROSE:
                    # A line a sentence in its group's paragraph, lighting its word's part; its
                    # first word held to the next, so no "I" is left alone at a line's end.
                    text = re.sub(r"^(\S{1,2}) ", "\\1&nbsp;", text)
                    rows.append(f'<span class="globe-key-line"{at}>{text}</span>')
                    continue
                below = " \u00b7 ".join(work(w) for w in entry.get("works") or [])
                if entry.get("under"):
                    below = inline(entry["under"])
                below = f'<span class="globe-key-under">{below}</span>' if below else ""
                rows.append(f'<li class="globe-key-line"{at}>'
                            f'<span class="globe-key-tag">{inline(word)}</span>'
                            f'<span class="globe-key-row">{text}</span>{below}</li>')
            group_lit = list(dict.fromkeys(group_lit))
            at = f' data-lit="{" ".join(group_lit)}"' if group_lit else ""
            label = (f'<h3 class="globe-key-label">{inline(group["label"])}</h3>'
                     if group.get("label") else "")
            body = (f'<p class="globe-key-text">{" ".join(rows)}</p>' if GLOBE_KEY_PROSE
                    else f'<ul class="globe-key-rows">{"".join(rows)}</ul>')
            parts.append(f'          <div class="globe-key-part"{at}>{label}{body}</div>\n')
        kind = "is-prose" if GLOBE_KEY_PROSE else "is-box"
        return (f'        <div class="globe-key {kind}">\n' + "".join(parts)
                + '        </div>\n')

    def about_scales(self):
        """About's scales (ABOUT_SCALES, since 2026-11-22): site.json's "scales" as a title
        block under the paragraph, a cell each in the window-wide lines: its axis bubble and name
        (A Object, as over Archive's columns), the field it comes from ("field", the paragraph's
        Industrial, Graphic, and UX, and the architecture the user wanted as a kid), a line of
        their own account ("note", from the Q&A), and, when Archive is a plan and has images of
        that scale, a link to its column, "Archive (2)". None, no block."""
        scales = self.scales() if ABOUT_SCALES else []
        if not scales:
            return ""
        globe = ABOUT_ORBITS and ABOUT_GLOBE
        cells = []
        for c, scale in enumerate(scales):
            count = sum(1 for it in self.archive
                        if (it.get("scale") or "").lower() == scale["name"].lower())
            more = ""
            if ARCHIVE_PLAN and not ARCHIVE_MAP and count:  # the map has no columns
                more = (f'\n          <a class="scale-link" href="/archive/#{self.scale_id(scale)}">'
                        f'Archive ({count})</a>')
            field = (f'\n          <h3 class="scale-field">{inline(scale["field"])}</h3>'
                     if scale.get("field") else "")
            note = (f'\n          <p class="scale-note">{inline(scale["note"])}</p>'
                    if scale.get("note") else "")
            cells.append(
                f'        <li class="scale" data-orbit="{c + 1}">\n'
                f'          <p class="scale-name"><span class="bubble" aria-hidden="true">'
                f'{AXIS_LETTERS[c]}</span>{inline(scale["name"])}</p>{field}{note}{more}\n'
                '        </li>')
        drawing = self.orbits(scales) if ABOUT_ORBITS else ""
        kind = " has-orbits has-globe" if globe and drawing else " has-orbits" if drawing else ""
        if globe and drawing:
            # The globe's title is the heading, and its key says in words what the cells did
            # (globe_key), so there are no cells.
            return (f'    <section class="scales{kind}" aria-labelledby="scales-heading">\n'
                    f'{drawing}    </section>\n')
        return (f'    <section class="scales{kind}" '
                'aria-labelledby="scales-heading">\n'
                '      <h2 id="scales-heading" class="visually-hidden">Scales</h2>\n'
                f'{drawing}'
                f'      <ol class="scales-list" style="--cols: {len(scales)}">\n'
                + "\n".join(cells) + '\n      </ol>\n    </section>\n')

    # About's identity sheet (ABOUT_IDENTITY, since 2026-11-25) ------------------------------

    # The colors on the sheet, in order: the name each goes by, and its token in style.css,
    # whose value the sheet prints (read from there, so it says what the site uses).
    BRAND_COLORS = (("Paper", "--color-bg"), ("Ink", "--color-text"), ("Gray", "--color-subtle"),
                    ("Tracing paper", "--vellum"), ("Construction line", "--color-trace"))
    # The faces, as Type in style.css has them: the name, its cuts, what it sets, its family
    # (a class: is-display, is-text, is-mono).
    BRAND_FACES = (("Source Serif 4 Display", "300, italic", "Titles and sentences", "display"),
                   ("Source Serif 4 Text", "400, 500", "What's read", "text"),
                   ("IBM Plex Mono", "400", "What names, numbers, and leads somewhere", "mono"))
    # How wide a print of the website shows on the sheet.
    BRAND_PRINT_SIZES = "(min-width: 1200px) 36vw, (min-width: 768px) 60vw, 100vw"

    def css_tokens(self):
        """style.css's first :root block as {token: value}, read once."""
        if getattr(self, "_css_tokens", None) is None:
            with open(os.path.join(ASSET_DIR, "css", "style.css"), encoding="utf-8") as f:
                css = re.sub(r"/\*.*?\*/", "", f.read(), flags=re.S)
            root = re.search(r":root\s*\{(.*?)\n\}", css, re.S)
            self._css_tokens = {k: " ".join(v.split()) for k, v in
                                re.findall(r"(--[\w-]+)\s*:\s*([^;]+);", root.group(1) if root else "")}
        return self._css_tokens

    def brand_color(self, token):
        """A color token's value as the sheet prints it: a hex in capitals, or a see-through
        one as what it is at how much ("Paper at 72%"), the tracing paper with its blur."""
        t = self.css_tokens()
        value = t.get(token, "")
        if re.fullmatch(r"#[0-9a-fA-F]{6}", value):
            return value.upper()
        m = re.fullmatch(r"rgb\((\d+) (\d+) (\d+) / ([\d.]+)\)", value)
        if not m:
            return value
        hexed = "#{:02X}{:02X}{:02X}".format(*(int(v) for v in m.groups()[:3]))
        named = {t.get("--color-bg", "").upper(): "Paper", t.get("--color-text", "").upper(): "Ink"}
        said = f"{named.get(hexed, hexed)} at {round(float(m.group(4)) * 100)}%"
        if token == "--vellum" and t.get("--vellum-blur"):
            said += f", blur {t['--vellum-blur']}"
        return said

    def brand_logo(self):
        """The logo drawn as a part on a drawing (about_identity): assets/logo/logo.svg, the
        footer's cut, in ink over its construction in construction lines (the center line
        through both suns and one down each, each sun's rim and hollow, and hatched, the lens
        where their rims cross), called out as logo_key calls it out (DIGITAL, EVERYDAY LIFE,
        WHERE THEY MEET) and measured (the suns' middles apart, the rim's radius, the hollow's),
        in the logo's own units. The words are HTML over the drawing, placed in percent of it,
        so they stay 12px at any size. Assumes the logo as assets/logo has it since 2026-11-15:
        two suns side by side, each 100 to its rays' tips, its hollow 50."""
        parts = self.logo_parts(FOOTER_LOGO)
        if parts is None:
            return ""
        (x0, y0, w, h), shapes = parts
        k = h / 208                      # the logo's units as drawn (208 tall)
        rim, hollow = 100 * k, 50 * k
        cy = y0 + h / 2
        lx, rx = x0 + h / 2, x0 + w - h / 2
        mx = (lx + rx) / 2
        lens = math.sqrt(max(rim * rim - (mx - lx) ** 2, 0))  # half the lens, up and down
        bx, by, bw, bh = x0 - 64 * k, y0 - 104 * k, w + 128 * k, h + 196 * k
        edge_l, edge_r = bx + 8 * k, bx + bw - 8 * k
        dim_y = y0 - 30 * k              # the dimension over the suns
        shoulder = y0 - 78 * k           # the key's words' line
        lean = (cy - shoulder) * math.tan(math.radians(25))
        foot = y0 + h + 58 * k
        diag = math.cos(math.radians(45))
        turn = (rim + 26 * k) * diag     # where the radii's leaders turn level, across and down
        low = cy + turn

        def f(v):
            return f"{v:.1f}"

        def tag(x, y, text, at):
            return (f'<span class="brand-tag" data-at="{at}" style="left: {(x - bx) / bw * 100:.2f}%; '
                    f'top: {(y - by) / bh * 100:.2f}%">{text}</span>')

        def units(v):
            return f"{v / k:g}"

        construction = (
            f'<path class="brand-centerline" d="M{f(edge_l)} {f(cy)}H{f(edge_r)}'
            f'M{f(lx)} {f(dim_y - 12 * k)}V{f(y0 + h + 16 * k)}'
            f'M{f(rx)} {f(dim_y - 12 * k)}V{f(y0 + h + 16 * k)}"/>'
            + "".join(f'<circle cx="{f(x)}" cy="{f(cy)}" r="{f(r)}"/>'
                      for x in (lx, rx) for r in (rim, hollow)))
        lens_d = (f'M{f(mx)} {f(cy - lens)}A{f(rim)} {f(rim)} 0 0 1 {f(mx)} {f(cy + lens)}'
                  f'A{f(rim)} {f(rim)} 0 0 1 {f(mx)} {f(cy - lens)}Z')
        s = 4 * k                        # a slash's reach, at each end of the dimension
        ink = (f'M{f(lx)} {f(dim_y)}H{f(rx)}'
               f'M{f(lx - s)} {f(dim_y + s)}L{f(lx + s)} {f(dim_y - s)}'
               f'M{f(rx - s)} {f(dim_y + s)}L{f(rx + s)} {f(dim_y - s)}'
               f'M{f(lx)} {f(cy)}L{f(lx - lean)} {f(shoulder)}H{f(edge_l)}'
               f'M{f(rx)} {f(cy)}L{f(rx + lean)} {f(shoulder)}H{f(edge_r)}'
               f'M{f(mx)} {f(cy)}V{f(foot)}'
               f'M{f(rx)} {f(cy)}L{f(rx + turn)} {f(low)}H{f(edge_r)}'
               f'M{f(lx)} {f(cy)}L{f(lx - turn)} {f(low)}H{f(edge_l)}')
        dots = "".join(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r * k)}"/>' for x, y, r in (
            (lx, cy, 4), (rx, cy, 4), (mx, cy, 4),
            (rx + rim * diag, cy + rim * diag, 2.5), (lx - hollow * diag, cy + hollow * diag, 2.5)))
        svg = (f'<svg viewBox="{f(bx)} {f(by)} {f(bw)} {f(bh)}" aria-hidden="true" focusable="false">'
               '<defs><pattern id="brand-hatch" width="5" height="5" patternUnits="userSpaceOnUse" '
               'patternTransform="rotate(45)"><path d="M0 0V5"/></pattern></defs>'
               f'<g class="brand-construction">{construction}</g>'
               f'<path class="brand-lens" d="{lens_d}"/>'
               f'{shapes}'
               f'<path class="brand-lines" d="{ink}"/>'
               f'<g class="brand-dots">{dots}</g></svg>')
        tags = "".join((
            tag(mx, dim_y - 7 * k, units(rx - lx), "bc"),
            tag(edge_l, shoulder - 7 * k, "Digital", "bl"),
            tag(edge_r, shoulder - 7 * k, "Everyday life", "br"),
            tag(mx, foot + 7 * k, "Where they meet", "tc"),
            tag(edge_r, low - 7 * k, f"R {units(rim)}", "br"),
            tag(edge_l, low - 7 * k, f"R {units(hollow)}", "bl")))
        return (f'        <div class="brand-drawing" style="aspect-ratio: {f(bw)} / {f(bh)}">'
                f'{svg}{tags}</div>\n')

    @staticmethod
    def brand_ring(words, d=176):
        """Words round a ring, twice, a dot after each, with an X across its middle (the user's
        moodboard poster's ringed seal), d px across, its words 11px (style.css)."""
        c = d / 2
        r = c - 12                       # the words' line; they stand outside it
        text = esc(" · ".join([words.upper()] * 2) + " · ")
        x = (r - 6) * math.cos(math.radians(45))
        return (f'<svg class="brand-ring" viewBox="0 0 {d} {d}" width="{d}" height="{d}" '
                'aria-hidden="true" focusable="false">'
                f'<path id="brand-ring-line" d="M{c - r:.1f} {c}a{r:.1f} {r:.1f} 0 1 1 {2 * r:.1f} 0'
                f'a{r:.1f} {r:.1f} 0 1 1 {-2 * r:.1f} 0" fill="none"/>'
                f'<circle cx="{c}" cy="{c}" r="{r - 6:.1f}"/>'
                f'<path d="M{c - x:.1f} {c - x:.1f}L{c + x:.1f} {c + x:.1f}'
                f'M{c + x:.1f} {c - x:.1f}L{c - x:.1f} {c + x:.1f}"/>'
                f'<text><textPath href="#brand-ring-line" textLength="{2 * math.pi * r:.1f}" '
                f'lengthAdjust="spacing">{text}</textPath></text></svg>')

    def brand_prints(self, pages):
        """The website's pages as prints on the sheet, each a link to its page, its name and
        address over it, the parts its "traces" name boxed on it in ink and numbered ([1]), and
        those listed under it by number, name, and note."""
        prints = []
        n = 0
        for i, page in enumerate(pages):
            where = f"content/site.json: identity.pages[{i}]"
            name, href = need(page, "name", where), need(page, "href", where)
            rel = media_path(need(page, "src", where), "assets/images/about")
            img = self.img(rel, "", "wide", name, decorative=True, sizes=self.BRAND_PRINT_SIZES)
            traces, legend = [], []
            for t in page.get("traces") or []:
                n += 1
                box = t.get("box")
                if not (isinstance(box, list) and len(box) == 4
                        and all(isinstance(v, (int, float)) for v in box)):
                    raise BuildError(f'{where}: a trace\'s "box" should be [left, top, width, '
                                     'height], in percent of the print, like [0, 0, 100, 6.4].')
                x, y, w, h = box
                traces.append(f'<span class="brand-trace" style="left: {x:g}%; top: {y:g}%; '
                              f'width: {w:g}%; height: {h:g}%"><span class="brand-trace-no">'
                              f'[{n}]</span></span>')
                note = (f' <span class="brand-legend-note">{inline(t["note"])}</span>'
                        if t.get("note") else "")
                legend.append(f'<li><span class="brand-legend-no">[{n}]</span> '
                              f'{inline(need(t, "name", where))}{note}</li>')
            legend = f'<ol class="brand-legend">{"".join(legend)}</ol>' if legend else ""
            prints.append(
                f'          <li class="brand-print is-{i + 1}"><a href="{esc(href)}">'
                f'<span class="brand-print-name">{inline(name)} '
                f'<span class="brand-print-path">{esc(href)}</span></span>'
                f'<span class="brand-print-sheet">{img}'
                f'<span class="brand-print-traces" aria-hidden="true">{"".join(traces)}</span>'
                f'</span></a>{legend}</li>')
        return '        <ul class="brand-prints">\n' + "\n".join(prints) + '\n        </ul>\n'

    def about_identity(self):
        """The site's identity on one sheet (ABOUT_IDENTITY, since 2026-11-25 night, the user's
        ask: their logo, website, and identity, on tracing paper as a poster on their moodboard
        is: a collage printed under the sheet, construction lines and registration marks over
        it in ink, numbered parts in a mono, big type), after the Q&A. Under the sheet, as a
        print seen through it, the logo, huge and soft. Over it, a strip (the sheet's title,
        "Identity", what's on it, and its number: sheet 000, the set's cover, of as many as
        Work has), then five parts, each headed by a detail callout (its number over the
        sheet's, as a project's sections are): 01 the logo drawn with its construction, key,
        and measures (brand_logo); 02 the website, its "pages" as prints that link to them,
        the ink tracing their parts (brand_prints); 03 the type, the name set big in the
        display face, the three faces each in itself, and beside them a ring of site.json's
        "identity" "ring" words in the mono (brand_ring); 04 the paper and ink, each color's swatch,
        name, and value (from style.css); 05 the drawing's parts, each drawn as the site draws
        it, and the "drawing" note. Its lines are construction lines with a + where they
        cross, as Work's grid's are. No "identity", no sheet."""
        ident = self.site.get("identity") if ABOUT_IDENTITY else None
        if not ident:
            return ""
        pages = ident.get("pages") or []
        if not isinstance(pages, list):
            raise BuildError('content/site.json (identity): "pages" should be a list like '
                             '[{"src": "site-work.jpg", "name": "Work", "href": "/"}].')
        sheet = "000"

        def cell(cls, no, label, body):
            return (f'      <div class="brand-cell brand-{cls}">\n'
                    f'        <h3 class="brand-label">{self.callout(f"{no:02d}", sheet)}'
                    f'<span>{label}</span></h3>\n{body}      </div>\n')

        def note(text):
            return f'        <p class="brand-note">{inline(text)}</p>\n' if text else ""

        ring = self.brand_ring(ident["ring"]) if ident.get("ring") else ""
        logo = self.brand_logo()
        logo_cell = cell("logo", 1, "Logo", logo + note(ident.get("logoNote")))
        site_cell = cell("site", 2, "Website", self.brand_prints(pages)) if pages else ""

        first, _, rest = self.site["name"].partition(" ")
        faces = "\n".join(
            f'          <div class="brand-face is-{cls}"><dt>{esc(name)}</dt>'
            f'<dd>{esc(cuts)} · {esc(use)}</dd></div>'
            for name, cuts, use, cls in self.BRAND_FACES)
        type_cell = cell("type", 3, "Type", (
            f'        <p class="brand-specimen" aria-hidden="true"><em>{esc(first)}</em>'
            f'{" " + esc(rest) if rest else ""}</p>\n'
            f'        <dl class="brand-faces">\n{faces}\n        </dl>\n'
            '        <p class="brand-alphabet" aria-hidden="true">'
            'ABCDEFGHIJKLMNOPQRSTUVWXYZ<br>abcdefghijklmnopqrstuvwxyz 0123456789</p>\n'
            + (f'        {ring}\n' if ring else "")))

        colors = "\n".join(
            f'          <li class="brand-color"><span class="brand-chip is-{token[2:]}" '
            f'aria-hidden="true"></span><span class="brand-color-name">{esc(name)}</span>'
            f'<span class="brand-color-value">{esc(self.brand_color(token))}</span></li>'
            for name, token in self.BRAND_COLORS)
        color_cell = cell("paper", 4, "Paper and ink",
                          f'        <ul class="brand-colors">\n{colors}\n        </ul>\n')

        drawn = (
            ("Registration mark", '<span class="brand-part-mark"></span>'),
            ("Axis bubble", '<span class="bubble">A</span>'),
            ("Detail callout", self.callout("01", sheet)),
            ("Dimension line", '<svg viewBox="0 0 96 24" width="96" height="24"><path '
                               'd="M4 12H92M4 4V20M92 4V20M0 16L8 8M88 16L96 8"/></svg>'),
            ("Orbit", '<svg viewBox="0 0 96 40" width="96" height="40"><ellipse cx="48" cy="20" '
                      'rx="45" ry="14" transform="rotate(-9 48 20)"/><circle class="is-dot" '
                      'cx="90" cy="12.5" r="3"/><circle cx="48" cy="20" r="4"/></svg>'),
            ("Binder holes", '<span class="brand-part-holes"></span>'))
        parts = "\n".join(
            f'          <li class="brand-part"><span class="brand-part-art" aria-hidden="true">'
            f'{art}</span><span class="brand-part-name">{name}</span></li>' for name, art in drawn)
        parts_cell = cell("parts", 5, "Drawing",
                          f'        <ul class="brand-part-list">\n{parts}\n        </ul>\n'
                          + note(ident.get("drawingNote")))

        # Under the paper: the logo, and the two things its suns stand for, huge and soft.
        deep = (self.read_logo(FOOTER_LOGO, "brand-deep-logo") or "") + (
            '<span class="brand-deep-word is-1">Digital</span>'
            '<span class="brand-deep-word is-2">Everyday life</span>')
        title = inline(ident.get("title") or "Identity")
        return (
            '    <section class="brand" aria-labelledby="brand-heading">\n'
            f'      <div class="brand-deep" aria-hidden="true">{deep}</div>\n'
            '      <div class="brand-strip">\n'
            f'        <h2 id="brand-heading" class="brand-title">{title}</h2>\n'
            '        <p class="brand-contents">Logo, website, type, paper and ink, drawing</p>\n'
            f'        <p class="brand-sheet-no">Sheet {sheet} / {len(self.items):03d}</p>\n'
            '      </div>\n'
            f'{logo_cell}{site_cell}{type_cell}{color_cell}{parts_cell}'
            '    </section>\n')

    # About's Q&A as a poster (ABOUT_POSTER, since 2026-11-25 night) --------------------------

    def about_poster(self):
        """The Q&A as a poster on tracing paper (ABOUT_POSTER; the user's ask, after a poster
        on their moodboard: its visual language, the Q&A's words, all on one screen), after
        the Q&A and ending on the footer's line: one sheet, as tall as the screen under the
        header, the poster drawn as big as fits on it. Wide (16:10) where the screen is wider
        than tall, tall (9:16) where it isn't (poster_wide, poster_tall). Each question its
        heading (■ 01° and the question, from "qa"), its answer in the poster's parts, the
        words from site.json's "qaPoster" (the user's own answers, cut down): 01 the
        architect they wanted to be, big in the display face, the times life came near it in
        rows, "I never became one."; 02 Chicago, its two buildings as empty frames, [1] and
        [2], and the answer's first words round a ring; 03 the fields as boxes joined to how
        people actually live; 04 AI, over a gray block under the paper, TypeLab and Clack as
        prints; 05 Light Life, big, a print of the lamps, its years on a dimension line, its
        last line; 06 what's next, under a black bar, big in the mono, "anywhere" and "I love
        exploring" standing in pills on the middle line. Under the paper the logo, huge.
        The poster repeats the Q&A, so screen readers skip it."""
        poster = self.site.get("qaPoster") if ABOUT_POSTER else None
        if not poster:
            return ""
        qs = [i.get("q", "") for i in self.site["about"].get("qa") or []]
        if len(qs) < 6:
            raise BuildError('content/site.json: the Q&A poster ("qaPoster") draws the six '
                             'questions in "about" "qa"; it has fewer.')
        logo, small = self.logo_parts(FOOTER_LOGO), self.logo_parts(HEADER_LOGO)
        if logo is None or small is None:
            return ""
        return ('    <section id="qa-poster" class="qp" aria-label="The Q&amp;A as a poster">\n'
                f'      {self.poster_wide(poster, qs, logo, small)}\n'
                f'      {self.poster_tall(poster, qs, logo, small)}\n'
                '    </section>\n')

    def poster_src(self, rel):
        rel = rel.lstrip("/")
        if not exists(rel):
            self.warnings.append(f"{rel} (the Q&A poster) is missing.")
        return url_for(rel)

    def poster_title_block(self, p, x, y, w, h, small, size):
        """The poster's title block: the logo and the name, the drawing, the page, who drew
        it, its scale (none: N.T.S.), the year, a north arrow, and the sheet's number big."""
        def mark(at, top, cw, ch):
            p.logo(at + size, top + (ch - ch * 0.56) / 2, ch * 0.56 * 512 / 313, small,
                   "qp-logo")
            p.serif(at + size * 2 + ch * 0.92, top + ch - size * 1.1, self.site["name"],
                    ch * 0.5)

        def arrow(at, top, cw, ch):
            p.north(at + cw / 2 - size, top + ch / 2 + 2, ch * 0.24, size)
        unit = (w - 0.26 * w - 0.12 * w) / 6
        p.title_block(x, y, w, h, (
            (0.26 * w, None, None, mark),
            (unit, "Drawing", "Q&A", None),
            (unit, "Page", "About", None),
            (unit, "Drawn by", "K. Park", None),
            (unit, "Scale", "N.T.S.", None),
            (unit, "Date", "2026", None),
            (unit, None, None, arrow),
            (0.12 * w, "Sheet", "000", "big")), size)

    def poster_wide(self, P, qs, logo, small):
        """The poster 1600 x 1000 as a drawing sheet: its border and zones, a title block at
        its foot, three column lines with their bubbles and dimensions; the architect and
        the fields between the edge and line 1, Chicago between 1 and 2, the pills on 2, what's
        next, Light Life, and AI from 3 to the edge, Light Life's years as levels from 2."""
        p = Poster("wide", 1600, 1000)
        T, L = 13, 14               # the small text, the titles
        kid, chi, fld, ai, ll, nx = (P["kid"], P["chicago"], P["fields"], P["ai"],
                                     P["lightLife"], P["next"])

        # Under the paper: the logo huge, the fields' last words.
        p.logo(150, -10, 940, logo, "qp-deep-logo", deep=True)
        p.mono(452, 530, fld["under"], 30, cls="qp-deep-word", deep=True)

        # The sheet: border and zones, the title block, the column lines.
        p.sheet(8, 5)
        self.poster_title_block(p, 34, 896, 1532, 70, small, 14)
        p.grid((470, 790, 1000), ("1", "2", "3"), 62, 896, 14, 14,
               dims=(34, 470, 790, 1000, 1566), dim_y=98)
        for x, y, a in ((470, 520, 12), (790, 830, 16)):
            p.cross(x, y, a)
        p.checker(436, 790, 12)
        p.checker(964, 122, 12)

        # 01, the architect.
        x, w = 56, 394
        y = p.dtitle(x, 148, w, 1, qs[0], L)
        p.mono(x, y + 16, kid["text"], T, width=w)
        p.serif(x - 4, 306, kid["word"], 84)
        p.mono(x, 328, kid["caption"], T, cls="is-quiet")
        y = p.table(x, 340, w, (0.1, 0.42, 0.48), ("No.", "Where", "What"),
                    [[f"{i + 1:02d}", a, b] for i, (a, b) in enumerate(kid["rows"])], T, 24)
        p.serif(x, y + 44, kid["end"], 28, italic=True)

        # 03, the fields.
        y = p.dtitle(x, 586, w, 3, qs[2], L)
        p.mono(x, y + 16, fld["text"], T, width=w)
        p.net(x + w / 2, 700, fld["names"], fld["middle"], T, 132)

        # 02, Chicago: its buildings as details, the first words round a ring.
        bx, bw = 486, 290
        y = p.dtitle(bx, 148, bw, 2, qs[1], L)
        p.mono(bx, y + 16, chi["text"], T, width=bw)
        (n1, w1), (n2, w2) = chi["places"][:2]
        p.frame(bx + 14, 256, 150, 112, "[1]")
        p.dtitle(bx + 14, 410, 168, 1, n1, 12, sheet="02")
        p.mono(bx + 52, 432, w1, 12, cls="is-quiet")
        p.frame(676, 280, 132, 96, "[2]")
        p.dtitle(676, 420, 156, 2, n2, 12, sheet="02")
        p.mono(714, 442, w2, 12, cls="is-quiet")
        p.ring(630, 650, 84, chi["ring"], 13)

        # On line 2: where.
        p.pills(790, 480, nx["pills"], 14, 14)
        p.serif(828, 424, "?", 236)

        # 06, what's next.
        rx, rw = 1016, 540
        p.dtitle(rx, 148, rw, 6, qs[5], L)
        p.mono(rx, 204, nx["title"][0], 28)
        p.mono(rx, 238, nx["title"][1], 28)
        p.mono(rx, 270, nx["text"], T, width=rw)

        # 05, Light Life: its years as levels, a section's floors, from line 2.
        p.dtitle(rx, 352, rw, 5, qs[4], L)
        p.serif(rx - 3, 420, ll["title"], 60)
        p.image(1388, 372, 168, 100, self.poster_src(ll["image"]))
        p.mono(1556, 492, ll["line"], 11, anchor="end", cls="is-quiet")
        p.levels(806, 1360, 594, ll["years"], 40, 12, 896, 470)
        p.serif(806, 632, ll["quote"][0], 22, italic=True)
        p.serif(806, 658, ll["quote"][1], 22, italic=True)

        # 04, AI: a room in section, its walls hatched.
        p.walls(1004, 674, 556, 214, 10)
        p.dtitle(rx + 6, 714, rw - 28, 4, qs[3], L)
        p.serif(rx + 6, 766, ai["title"][0], 30)
        p.serif(rx + 6, 798, ai["title"][1], 30)
        p.mono(rx + 6, 822, ai["text"], 11, width=316)
        for i, (name, src) in enumerate(ai["works"][:2]):
            ix = 1352 + i * 102
            p.image(ix, 742, 88, 100, self.poster_src(src))
            p.mono(ix, 864, f"[{name}]", 11)
        return p.svg("is-wide")

    def poster_tall(self, P, qs, logo, small):
        """The poster 900 x 1600, for a screen taller than wide, as the wide one is drawn,
        in two columns round column line 2: the architect and the fields down the left,
        what's next, Chicago, Light Life and AI down the right; fewer words."""
        p = Poster("tall", 900, 1600)
        T, L = 19, 19
        kid, chi, fld, ai, ll, nx = (P["kid"], P["chicago"], P["fields"], P["ai"],
                                     P["lightLife"], P["next"])
        p.logo(-90, 400, 1080, logo, "qp-deep-logo", deep=True)
        p.mono(50, 1060, fld["under"], 26, cls="qp-deep-word", deep=True)

        p.sheet(4, 8)
        self.poster_title_block_tall(p, 34, 1466, 832, 100, small, 17)
        p.grid((450,), ("2",), 64, 1466, 18, 19, dims=(34, 450, 866), dim_y=108)
        for x, y, a in ((450, 770, 14), (866, 560, 12), (34, 1000, 12)):
            p.cross(x, y, a)
        p.checker(404, 1080, 16)

        # Left: 01, 03, the ring.
        x, w = 52, 380
        y = p.dtitle(x, 176, w, 1, qs[0], L)
        p.mono(x, y + 24, kid["text"], T, width=w)
        p.serif(x - 4, 420, kid["word"], 80)
        p.mono(x, 450, kid["caption"], 16, cls="is-quiet")
        y = p.table(x, 466, w, (0.14, 0.86), ("No.", "Where, what"),
                    [[f"{i + 1:02d}", (a, b)] for i, (a, b) in enumerate(kid["rows"])], 16, 50)
        p.serif(x, y + 48, kid["end"], 32, italic=True)

        y = p.dtitle(x, 860, w, 3, qs[2], L)
        p.net(x + w / 2, y + 26, fld["names"], fld["middle"], 17, 128)
        p.ring(214, 1250, 100, chi["ring"], 18)

        # Right: 06, 02, 05, 04.
        rx, rw = 472, 394
        y = p.dtitle(rx, 176, rw, 6, qs[5], L)
        p.mono(rx, y + 30, nx["title"][0], 23)
        p.mono(rx, y + 62, nx["title"][1], 23)
        p.mono(rx, y + 98, nx["text"], T, width=rw)

        y = p.dtitle(rx, 490, rw, 2, qs[1], L)
        p.mono(rx, y + 24, chi["text"], T, width=rw)
        (n1, w1), (n2, w2) = chi["places"][:2]
        p.frame(rx + 10, 640, 160, 104, "[1]", size=16)
        p.frame(rx + 210, 660, 170, 84, "[2]", size=16)
        p.mono(rx + 10, 776, n1, 16)
        p.mono(rx + 210, 776, n2, 16)

        p.pills(450, 812, nx["pills"], 19, 16)

        y = p.dtitle(rx, 870, rw, 5, qs[4], L)
        p.serif(rx - 3, y + 74, ll["title"], 62)
        p.image(rx, y + 96, rw, 130, self.poster_src(ll["image"]))
        p.levels(rx, 866, 1262, [(y_, "") for y_, _ in ll["years"]], 32, 16, rx + 120, 200)
        p.serif(rx, 1290, ll["quote"][0], 21, italic=True)
        p.serif(rx, 1314, ll["quote"][1], 21, italic=True)

        p.walls(462, 1328, 404, 130, 9)
        p.dtitle(rx + 4, 1368, rw - 24, 4, qs[3], 17)
        p.serif(rx + 4, 1412, ai["title"][0], 27)
        p.serif(rx + 4, 1441, ai["title"][1], 27)
        return p.svg("is-tall")

    def poster_title_block_tall(self, p, x, y, w, h, small, size):
        """The tall poster's title block: two rows, the logo and the name over the drawing,
        who drew it, the scale and the year, the sheet's number big at the right."""
        half = h / 2
        p.path(f"M{num(x)} {num(y)}H{num(x + w)}", "qp-line qp-heavy")
        p.path(f"M{num(x)} {num(y + half)}H{num(x + w * 0.8)}")
        p.path(f"M{num(x + w * 0.8)} {num(y)}V{num(y + h)}")
        p.logo(x + size, y + 10, 52, small, "qp-logo")
        p.serif(x + size + 66, y + half - 12, self.site["name"], 30)
        p.north(x + w * 0.8 - 46, y + half / 2 + 2, 12, 14)
        cells = (("Drawing", "Q&A"), ("Drawn by", "K. Park"), ("Scale", "N.T.S."),
                 ("Date", "2026"))
        cw = w * 0.8 / len(cells)
        for i, (label, value) in enumerate(cells):
            cx = x + i * cw
            if i:
                p.path(f"M{num(cx)} {num(y + half)}V{num(y + h)}")
            p.mono(cx + 12, y + half + 18, label, 13, cls="is-quiet")
            p.mono(cx + 12, y + h - 10, value, size)
        p.mono(x + w * 0.8 + 14, y + 22, "Sheet", 13, cls="is-quiet")
        p.serif(x + w * 0.8 + 12, y + h - 16, "000", 50)

    def about_story(self, about, script=True):
        """About's story (ABOUT_STORY): about's "story", a list of steps like
        {"figure": "magpie", "lead": "A line or two.", "text": "More, smaller."}, "text" a
        string or a list of paragraphs, [label](/work/slug/) a link, *words* in the lead set in
        the persimmon's color. "figure" is one of ABOUT_FIGURES; "said" (optional) is what the
        figure says, for screen readers (POP!'s "POP!"), put after the lead. The figures are
        drawn by about.js on one canvas that stays in the window beside the steps (script=False
        leaves about.js out: About's film loads it only if the film can't play)."""
        steps = about.get("story") or []
        if not isinstance(steps, list) or not all(
                isinstance(s, dict) and s.get("figure") in ABOUT_FIGURES
                and isinstance(s.get("lead"), str) for s in steps):
            raise BuildError('content/site.json (about): "story" should be a list like '
                             '[{"figure": "magpie", "lead": "A line.", "text": "More."}], each '
                             f'figure one of {", ".join(ABOUT_FIGURES)}.')
        if not steps:
            return ""
        for rel in ABOUT_FIGURES.values():
            if not os.path.exists(os.path.join(ROOT, rel)):
                raise BuildError(f"{rel} is missing: run python3 tools/about/figures.py.")
        figures = json.dumps({k: f"{url_for(rel)}?v={file_version(rel)}"
                              for k, rel in ABOUT_FIGURES.items()})
        rows = []
        for n, step in enumerate(steps):
            text = step.get("text") or []
            if isinstance(text, str):
                text = [text]
            lead = EMPHASIS_RE.sub(r"<em>\1</em>", inline(step["lead"].strip()))
            said = (f'<span class="visually-hidden"> {inline(step["said"])}</span>'
                    if step.get("said") else "")
            # the first step's lead is the page's heading
            tag = "h1" if n == 0 else "h2"
            body = "".join(f'\n            <p class="story-text">{inline(t.strip())}</p>'
                           for t in text if t.strip())
            # the words in a box as tall as the stage, held (sticky) beside the figure while
            # the step goes by, so they rest in the middle as the figure does
            rows.append(
                f'        <div class="story-step" data-figure="{step["figure"]}">\n'
                '          <div class="story-words">\n'
                f'            <{tag} class="story-lead">{lead}{said}</{tag}>{body}\n'
                '          </div>\n'
                '        </div>')
        return ('    <section class="about-story">\n'
                '      <div class="story-stage" aria-hidden="true">\n'
                f'        <canvas class="story-canvas" data-figures="{esc(figures)}"></canvas>\n'
                '      </div>\n'
                '      <div class="story-steps">\n' + "\n".join(rows) + '\n      </div>\n'
                '    </section>\n'
                + (f'    <script src="/assets/js/about.js?v={file_version("assets/js/about.js")}" '
                   'defer></script>\n' if script else ""))

    @staticmethod
    def story_words(story):
        """The story's words as plain text, each step's lead and texts, " / " between, as
        tools/about/film.py's signature() reads them: what the film was made from."""
        parts = []
        for step in story:
            texts = step.get("text") or []
            parts += [step["lead"]] + ([texts] if isinstance(texts, str) else texts)
        plain = (re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", p).replace("*", "").strip() for p in parts
                 if p.strip())
        return " / ".join(plain)

    def about_film(self, about, down=True):
        """About's film (ABOUT_FILM): a screen a window tall at the page's top, the film in it
        (its address in data-src: about-film.js sets it only when it plays) and over it the
        story's words as subtitles, each with its times (data-at, data-to, in seconds into the
        film), and the place's name for the frame's corner, all from ABOUT_FILM_CUES; under them
        its one button (since 2026-12-14; a player's bar on 2026-12-13): Replay once played,
        Play while held; and, down (the page has its Q&A), in the button's place while it plays,
        an arrow down to the Q&A. The film's burn, its length and the frame it rests on
        (ABOUT_FILM_STILL) on the screen for about-film.js; about.js's address for the story's
        steps, if the film can't play. about-film.js is loaded
        at once, not deferred, so it decides before the page shows. The picture and the words
        are hidden from screen readers: they read the story's steps (about_story), which the
        page keeps out of sight while the film is on."""
        for rel in (ABOUT_FILM_VIDEO, ABOUT_FILM_CUES):
            if not os.path.exists(os.path.join(ROOT, rel)):
                raise BuildError(f"{rel} is missing: run python3 tools/about/film.py, or set "
                                 "ABOUT_FILM to False.")
        with open(os.path.join(ROOT, ABOUT_FILM_CUES), encoding="utf-8") as f:
            cues = json.load(f)
        if cues.get("story") != self.story_words(about.get("story") or []):
            raise BuildError("site.json's about story has changed since the film was made: run "
                             "python3 tools/about/film.py again (its words are the film's "
                             "subtitles, its scenes as long as they take).")
        num = lambda v: f"{float(v):g}"
        lines = []
        for line in cues["lines"]:
            pop = " is-pop" if line.get("pop") else ""
            lines.append(f'        <p class="film-line{pop}" data-at="{num(line["at"])}" '
                         f'data-to="{num(line["to"])}">{esc(line["text"])}</p>')
        place = cues.get("place")
        place = (f'      <p class="film-place" data-at="{num(place["at"])}" '
                 f'data-to="{num(place["to"])}">{esc(place["text"])}</p>\n' if place else "")
        src = f"{url_for(ABOUT_FILM_VIDEO)}?v={file_version(ABOUT_FILM_VIDEO)}"
        story_js = f"/assets/js/about.js?v={file_version('assets/js/about.js')}"
        length = float(cues["duration"])
        return ('    <section class="about-film" aria-label="The story, as a film" '
                f'data-burn="{num(cues["burn"][0])},{num(cues["burn"][1])}" '
                f'data-length="{num(length)}" data-still="{num(ABOUT_FILM_STILL)}" '
                f'data-story-js="{esc(story_js)}">\n'
                f'      <video class="film-video" data-src="{esc(src)}" muted playsinline '
                'preload="auto" disablepictureinpicture disableremoteplayback aria-hidden="true">'
                '</video>\n'
                '      <div class="film-subtitles" aria-hidden="true">\n' + "\n".join(lines)
                + '\n      </div>\n'
                + place.replace('<p class="film-place"', '<p class="film-place" aria-hidden="true"') +
                '      <div class="film-controls">'
                '<button class="film-play" type="button" aria-label="Replay" data-state="replay">'
                f'{FILM_ICONS["play"]}{FILM_ICONS["replay"]}</button></div>\n'
                + ('      <a class="film-down" href="#qa-heading" aria-label="Q&amp;A">'
                   f'{FILM_ICONS["down"]}</a>\n' if down else '') +
                '    </section>\n'
                f'    <script src="/assets/js/about-film.js?v={file_version("assets/js/about-film.js")}">'
                '</script>\n')

    def about_faq(self, about):
        """About's Q&A beside the story's columns (ABOUT_STORY): about_qa's items, each a
        question that opens its answer, numbered as Work's tiles are, under a heading.
        The list keeps the height it has with its longest answer open (since 2026-12-15, the
        user's ask: "펼쳤을때, 하단의 footer가 올라갔다 내려갔다 하지 않고, 고정된 위치에 있도록"),
        so the footer stays put as answers open and close: under it, in the same place, lies an
        unseen copy (.qa-ghost: hidden from screen readers, unreachable) of the questions, shut,
        and all the answers laid over one another, as tall as the longest; the white under the
        questions takes up the rest. Only one answer is open at a time, so the list is never
        taller. Laid out by the browser as the list is, so it holds from the first frame, for
        any width and once the fonts come in. (Set by main.js, measured, from earlier that day:
        the footer still dropped once, a few frames after the page showed.)"""
        qa = self.about_qa(about)
        start, end = qa.find('      <div class="qa">'), qa.rfind('    </section>')
        if start < 0:
            return ""
        items = about.get("qa") or []
        ghost = ('        <div class="qa qa-ghost" aria-hidden="true" inert>\n'
                 + "".join(f'          <div class="qa-item"><div class="qa-q">{inline(i["q"].strip())}'
                           '</div></div>\n' for i in items)
                 + '          <div class="qa-room">'
                 + "".join(f'<div class="qa-a">{self.qa_answer(i)}</div>' for i in items)
                 + '</div>\n        </div>\n')
        return ('\n    <section class="about-faq" aria-labelledby="qa-heading">\n'
                '      <h2 id="qa-heading" class="faq-heading">Q&amp;A</h2>\n'
                '      <div class="faq-list">\n'
                + qa[start:end].replace("\n      ", "\n        ").replace('      <div class="qa">', '        <div class="qa">', 1)
                + ghost + '      </div>\n    </section>\n')

    def build_about(self):
        s = self.site
        about = s["about"]
        if ABOUT_STORY:
            qa = self.about_faq(about)
            film = self.about_film(about, down=bool(qa)) if ABOUT_FILM else ""
            content = render("about-story.html",
                             story=film + self.about_story(about, script=not film),
                             qa=qa)
            self.page("about/index.html", "about", "/about/", f"About — {s['name']}",
                      s["description"], content,
                      "page-about is-story" + (" is-film" if film else ""), current="about",
                      image=self.og_image())
            return
        # Experience, under the paragraph, only while "experience" in content/site.json lists
        # jobs: taken out late on 2026-11-13 (the user's ask: the header's RESUME has them, and
        # About tells more of the story instead); put the list back to show it again. A job:
        # its role, then 'Company · Dates' under it (since 2026-11-12; role, company, and dates
        # a column each before), leaving out what's empty. The dot keeps to the company's last
        # word, so a wrapped line never starts with it.
        jobs = []
        for row in about.get("experience") or []:
            detail = "&nbsp;· ".join(inline(row[k]) for k in ("company", "dates") if row.get(k))
            jobs.append(
                '        <li>'
                f'<span class="experience-role">{inline(row.get("role", ""))}</span> '
                f'<span class="experience-detail">{detail}</span>'
                '</li>')
        experience = ""
        if jobs:
            experience = (
                '\n    <section class="about-list" aria-labelledby="experience-heading">\n'
                '      <h2 id="experience-heading" class="about-label">Experience</h2>\n'
                '      <ul class="experience">\n' + "\n".join(jobs) + '\n      </ul>\n'
                '    </section>\n')
        scales = self.about_scales()
        if 'class="orbits-figure is-globe"' in scales:
            scales += (f'    <script src="/assets/js/globe.js'
                       f'?v={file_version("assets/js/globe.js")}" defer></script>\n')
        content = render("about.html", statement=self.about_statement(about),
                         portrait=self.about_portrait(about),
                         scales=scales, experience=experience,
                         qa=self.about_qa(about), identity=self.about_identity(),
                         poster=self.about_poster())
        if ABOUT_SHEETS:
            content = f'    <div class="about-sheets">\n{content}    </div>\n'
        self.page("about/index.html", "about", "/about/", f"About — {s['name']}",
                  s["description"], content, "page-about", current="about",
                  image=self.og_image())

    def build_404(self):
        s = self.site
        # As the waiting screen since 2026-12-12 (the user's ask that evening: "대기 화면과 같이
        # 바꾸고, 프로세스 바 대신에 뒤로 갈 수 있게 안내해주는 버튼"): black, the header black
        # over it (main.js's DARK_BANDS), in the window's middle the small magpie flying in
        # place, and under it, where the waiting screen's row of dots lies, "404" and the way
        # back to Work (no outline: the user's ask); the sentence only for screen readers.
        # Before, that evening: the ? over 404 callout, the words at the left with a large
        # magpie beside them, bird and words stacked, the bird flying across with the words at
        # the foot.
        self.page("404.html", "404", "/404.html", f"Page not found — {s['name']}",
                  s["description"], render("404.html", flight=flight_canvas(),
                                           flight_script=flight_script()),
                  "page-not-found", noindex=True)

    def build_redirects(self):
        """Old addresses (REDIRECTS): a page that sends the visitor on at once, by meta refresh
        and by script (either works alone), with a plain link if both are off."""
        for old, (target, title) in REDIRECTS.items():
            self.write(f"{old}/index.html", render(
                "redirect.html", page_title=esc(f"{title} — {self.site['name']}"),
                target=esc(target), target_js=json.dumps(target), title=esc(title)))

    def build_crawl_files(self):
        """robots.txt, letting search engines in, and once the site's address is known
        (siteUrl), sitemap.xml, listing the pages in full: Home, Work, each project, Archive,
        About. Not the 404 or the old addresses that send visitors on. (Since 2026-11-09.)"""
        base = (self.site.get("siteUrl") or "").rstrip("/")
        robots = ["User-agent: *", "Allow: /"]
        if base:
            paths = ["/", *(["/work/"] if HOME_TRACK else []),
                     *(self.page_url(p) for p in self.pages),
                     "/archive/", "/about/"]
            urls = "".join(f"  <url><loc>{esc(base + path)}</loc></url>\n" for path in paths)
            self.write("sitemap.xml",
                       '<?xml version="1.0" encoding="UTF-8"?>\n'
                       '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                       f"{urls}</urlset>\n")
            robots.append(f"Sitemap: {base}/sitemap.xml")
        self.write("robots.txt", "\n".join(robots) + "\n")

    def report(self, seconds):
        pages = sum(1 for w in self.written
                    if w.endswith(".html") and w[:-len("/index.html")] not in REDIRECTS)
        print(f"Built {pages} pages into dist/ in {seconds:.2f}s")
        left = ", ".join(f"{k} {v}" for k, v in self.placeholder_counts.items() if v)
        if left:
            print(f"  [PLACEHOLDER] notes left: {left}")
        if self.missing_media:
            print(f"  {len(self.missing_media)} images/videos not added yet (gray placeholders shown)")
        if self.needs_small:
            print(f"  {len(self.needs_small)} large images have no smaller copy for phones yet: "
                  "run python3 build.py images")
        for w in dict.fromkeys(self.warnings):
            print(f"  Note: {w}")


def build(local_url=None):
    start = time.time()
    site = load_json("site.json")
    items = load_json("projects.json")
    archive = load_json("archive.json")
    if local_url and not site.get("siteUrl"):
        site["siteUrl"] = local_url  # local preview: full links point at this server
    elif not site.get("siteUrl") and os.environ.get("NETLIFY") == "true" and os.environ.get("URL"):
        # On Netlify, the site's main address (its own domain, once it has one), so link
        # previews and the sitemap work from the first deploy. (Since 2026-11-09.)
        site["siteUrl"] = os.environ["URL"]

    warnings = validate(site, items)
    validate_archive(archive)
    items.sort(key=lambda p: p["order"])  # stable: items with the same number keep the file's order
    builder = Builder(site, items, archive)
    builder.warnings += warnings
    os.makedirs(DIST_DIR, exist_ok=True)
    builder.copy_assets()
    if HOME_TRACK:  # otherwise Work's grid is the first page (build_work)
        builder.build_home()
    builder.build_work()
    builder.build_archive()
    pages = builder.pages
    for i, p in enumerate(pages):  # Previous / Next loop around the ends
        build_page = builder.build_project if "slug" in p else builder.build_collection
        build_page(p, pages[i - 1], pages[(i + 1) % len(pages)])
    builder.build_about()
    builder.build_404()
    builder.build_redirects()
    builder.build_crawl_files()
    builder.remove_stale()
    builder.report(time.time() - start)


# ---------------------------------------------------------------------------
# Smaller copies of images (python3 build.py images)

def make_small_copies():
    """A smaller copy next to each large image in assets/images/ that has none yet (sizes in
    small_target), with -small before its ending: cover-small.jpg next to cover.webp. Pages then
    take the copy where it's enough (phones, mostly) and the full image where it isn't. Uses
    sips, which comes with macOS; a WebP or AVIF image's copy is a JPG, since sips can't write
    those. The copies are files like any other: keep them in the folder and push them. Nothing in
    assets/images/ itself (og.png, the link preview, stays whole). (Since 2026-11-09.)"""
    if not shutil.which("sips"):
        sys.exit("This needs sips, which comes with macOS. On another computer, save the smaller "
                 "copies by hand (see README, Swap in real images and videos).")
    top = os.path.join(ASSET_DIR, "images")
    made, failed = 0, 0
    for dirpath, dirnames, filenames in os.walk(top):
        dirnames[:] = sorted(d for d in dirnames if not d.startswith("."))
        if dirpath == top:
            continue
        for name in sorted(filenames):
            stem, ext = os.path.splitext(name)
            if (name.startswith(".") or stem.endswith(SMALL_SUFFIX)
                    or ext.lower() not in SMALL_SOURCE_EXTS):
                continue
            rel = os.path.relpath(os.path.join(dirpath, name), ROOT).replace(os.sep, "/")
            size = media_size(rel)
            args = size and small_target(rel, size)
            if not args or small_copy(rel):
                continue
            out_ext = ext if ext.lower() in (".jpg", ".jpeg", ".png") else ".jpg"
            out = os.path.splitext(rel)[0] + SMALL_SUFFIX + out_ext
            fmt = [] if out_ext.lower() == ".png" else ["-s", "format", "jpeg",
                                                         "-s", "formatOptions", "82"]
            result = subprocess.run(["sips", *args, *fmt, os.path.join(ROOT, rel),
                                     "--out", os.path.join(ROOT, out)],
                                    capture_output=True, text=True)
            if result.returncode or not exists(out):
                failed += 1
                print(f"  Couldn't make {out}: {(result.stderr or result.stdout).strip()}")
                continue
            made += 1
            print(f"  {out}")
    print(f"Made {made} smaller {'copy' if made == 1 else 'copies'}"
          + (f", {failed} failed" if failed else "") + ".")


# ---------------------------------------------------------------------------
# Locking a project (python3 build.py lock <slug>; see LOCK_FOLDER)

LOCK_IMG_RE = re.compile(r"<img\b([^>]*)>")


def read_password():
    """The password from a prompt, typed twice (nothing shows, and it's kept nowhere), or from
    LOCK_PASSWORD when there's no prompt to type at. Spaces at its ends don't count (lock.js
    drops them too, as a pasted password often brings one), and it's compared in one Unicode
    form (NFC), so a password typed in Korean opens it however the keyboard put it together."""
    password = os.environ.get("LOCK_PASSWORD")
    if password is None:
        if not sys.stdin.isatty():
            sys.exit("Run this in Terminal, to type the password at its prompt, or set "
                     "LOCK_PASSWORD.")
        password = getpass.getpass("Password for the page (it won't show): ")
        if getpass.getpass("The same again: ") != password:
            sys.exit("The two didn't match. Nothing changed.")
    password = unicodedata.normalize("NFC", password.strip())
    if len(password) < LOCK_MIN_PASSWORD:
        sys.exit(f"Make it at least {LOCK_MIN_PASSWORD} characters (anyone can download the "
                 "sealed files and try passwords on them). Nothing changed.")
    return password


def seal(data, enc_key, mac_key):
    """data sealed: its counter block (a random 8 bytes, then a count from 0, as the browser's
    AES-CTR counts with length 64), the HMAC of the counter block and the ciphertext, then the
    ciphertext."""
    iv = os.urandom(8) + bytes(8)
    result = subprocess.run(["openssl", "enc", "-aes-256-ctr", "-K", enc_key.hex(),
                             "-iv", iv.hex(), "-nosalt"], input=data, capture_output=True)
    if result.returncode or len(result.stdout) != len(data):
        sys.exit("openssl couldn't encrypt: "
                 + result.stderr.decode("utf-8", "replace").strip())
    tag = hmac.new(mac_key, iv + result.stdout, hashlib.sha256).digest()
    return iv + tag + result.stdout


def lock_project(slug):
    """Seal a locked project's hero and sections, and their images, with a password, into
    LOCK_FOLDER/<slug>/ (replacing what's there): rendered as build_project would, from
    PRIVATE_DIR/<slug>/page.json and the images beside it, each image's address swapped for a
    number lock.js opens (01.bin...). The full-size image only (no smaller copy for phones), as
    the page opens once for one reader. Then build, and push LOCK_FOLDER/<slug>/."""
    if not shutil.which("openssl"):
        sys.exit("This needs openssl, which comes with macOS.")
    site, items, archive = (load_json(n) for n in ("site.json", "projects.json", "archive.json"))
    items.sort(key=lambda p: p["order"])
    p = next((x for x in items if x.get("slug") == slug), None)
    if not p:
        sys.exit(f"No project with the slug {slug!r} in content/projects.json.")
    if p.get("locked") is not True:
        sys.exit(f'Mark it "locked": true in content/projects.json first ({slug}).')
    src_dir = os.path.join(PRIVATE_DIR, slug)
    try:
        with open(os.path.join(src_dir, "page.json"), encoding="utf-8") as f:
            private = json.load(f)
    except FileNotFoundError:
        sys.exit(f"No {os.path.join(src_dir, 'page.json')}: the hero and blocks to seal, as "
                 '{"hero": {...}, "blocks": [...]}, with their images beside it.')
    except json.JSONDecodeError as e:
        sys.exit(f"{os.path.join(src_dir, 'page.json')} isn't valid JSON: {e}")

    builder = Builder(site, items, archive)
    builder.write = lambda rel, text: None  # a missing image's stand-in: not written anywhere
    full = {**p, **private}
    folder = os.path.relpath(src_dir, ROOT).replace(os.sep, "/")
    sheet = SHEET_PROJECTS is True or slug in (SHEET_PROJECTS or ())
    builder.sheet = f"{items.index(p) + 1:03d}" if sheet else None
    if p.get("sheets") is True:
        # laid out as TypeLab's, as the page around it is (project_cover): the blocks one after
        # another, each as its kind asks (since 2026-12-14; sealed in the older sections until
        # then, restyled by style.css)
        builder.cover_page = builder.sheets_page = True
        builder.sheet = None
    try:
        hero = (builder.block(private["hero"], full, folder, hero=True)
                if private.get("hero") else "")
        blocks = builder.sections(private.get("blocks") or [], full, folder)
    except BuildError as e:
        sys.exit(f"{os.path.join(src_dir, 'page.json')}: {e}")
    if builder.missing_media:
        sys.exit("Not in " + src_dir + ": "
                 + ", ".join(sorted(os.path.basename(m) for m in builder.missing_media)))
    if re.search(r"<(?:video|source|iframe|object)\b", hero + blocks):
        sys.exit("Only text and images can be sealed for now (no videos or embeds).")

    files = {}  # absolute path -> its number

    def swap(m):
        attrs = re.sub(r'\s(?:srcset|sizes)="[^"]*"', "", m.group(1))
        src = re.search(r'\ssrc="([^"]*)"', attrs)
        path = os.path.normpath(os.path.join(ROOT, unquote(src.group(1)).lstrip("/")))
        if os.path.dirname(path) != os.path.normpath(src_dir):
            sys.exit(f"{src.group(1)} isn't in {src_dir}; keep a locked page's images there.")
        n = files.setdefault(path, f"{len(files) + 1:02d}")
        return f'<img{attrs[:src.start()]} data-lock="{n}"{attrs[src.end():]}>'

    hero, blocks = LOCK_IMG_RE.sub(swap, hero), LOCK_IMG_RE.sub(swap, blocks)
    password = read_password()
    salt = os.urandom(16)
    key = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, LOCK_ITERATIONS, 64)
    enc_key, mac_key = key[:32], key[32:]

    out_dir = os.path.join(ROOT, LOCK_FOLDER, slug)
    os.makedirs(out_dir, exist_ok=True)
    for name in os.listdir(out_dir):
        if name.endswith(".bin") or name == "lock.json":
            os.remove(os.path.join(out_dir, name))
    mime = {n: LOCK_MIME.get(os.path.splitext(path)[1].lower(), "application/octet-stream")
            for path, n in files.items()}
    page = json.dumps({"hero": hero, "blocks": blocks, "images": mime}, ensure_ascii=False)
    with open(os.path.join(out_dir, "page.bin"), "wb") as f:
        f.write(seal(page.encode("utf-8"), enc_key, mac_key))
    size = 0
    for path, n in files.items():
        with open(path, "rb") as f:
            sealed = seal(f.read(), enc_key, mac_key)
        with open(os.path.join(out_dir, f"{n}.bin"), "wb") as f:
            f.write(sealed)
        size += len(sealed)
    with open(os.path.join(out_dir, "lock.json"), "w", encoding="utf-8") as f:
        json.dump({"v": 1, "kdf": "PBKDF2-SHA256", "iterations": LOCK_ITERATIONS,
                   "salt": base64.b64encode(salt).decode("ascii"),
                   "cipher": "AES-256-CTR + HMAC-SHA256"}, f, indent=2)
        f.write("\n")
    rel = os.path.relpath(out_dir, ROOT)
    print(f"Sealed {p['title']}: its page and {len(files)} images ({size / 1e6:.1f} MB) in "
          f"{rel}/. Build, then push that folder.")


# ---------------------------------------------------------------------------
# Local server

def source_signature():
    sig = []
    for top in (CONTENT_DIR, TEMPLATE_DIR, ASSET_DIR):
        for dirpath, _, filenames in os.walk(top):
            for name in filenames:
                path = os.path.join(dirpath, name)
                try:
                    st = os.stat(path)
                except FileNotFoundError:
                    continue
                sig.append((path, st.st_mtime_ns, st.st_size))
    return sorted(sig)


def port_in_use(port):
    """True if another server answers on this port. Checks IPv6 too, because a browser
    may send "localhost" to ::1 and reach that server instead of this one."""
    for host in ("127.0.0.1", "::1"):
        try:
            with socket.create_connection((host, port), timeout=0.2):
                return True
        except OSError:
            pass
    return False


def serve(port):
    sys.stdout.reconfigure(line_buffering=True)  # print build reports right away, even when logged
    lock = threading.Lock()
    state = {"signature": None, "error": None, "url": None}
    # This server runs the build.py it started with. Once the file is edited, it builds in a
    # fresh Python with the file as it is now, so an old server never puts old pages back in
    # the shared dist/ (2026-12-10: 8002, up since before the new opening, kept rebuilding the
    # old opening's markup on refresh and Home showed its portrait sitting under the statement).
    code = os.path.abspath(__file__)
    loaded = os.stat(code).st_mtime_ns

    def build_fresh():
        run = subprocess.run([sys.executable, code, "build", "--local-url", state["url"]],
                             capture_output=True, text=True)
        print(run.stdout, end="")
        if run.returncode:
            raise BuildError((run.stderr.strip() or run.stdout.strip()).removeprefix("Build failed: "))

    def refresh():
        edited = os.stat(code).st_mtime_ns
        signature = source_signature() + [(code, edited)]
        with lock:
            if signature == state["signature"]:
                return
            state["signature"] = signature
            try:
                if edited == loaded:
                    build(state["url"])
                else:
                    build_fresh()
                state["error"] = None
            except Exception as e:  # show the problem in the browser instead of stopping
                state["error"] = str(e) if isinstance(e, BuildError) else f"{type(e).__name__}: {e}"
                print(f"Build failed: {state['error']}", file=sys.stderr)

    class Handler(SimpleHTTPRequestHandler):
        extensions_map = {
            **SimpleHTTPRequestHandler.extensions_map,
            ".avif": "image/avif", ".webp": "image/webp", ".svg": "image/svg+xml",
            ".woff2": "font/woff2", ".mp4": "video/mp4", ".webm": "video/webm",
            ".js": "text/javascript", ".pdf": "application/pdf",
        }

        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=DIST_DIR, **kwargs)

        def do_GET(self):
            path = urlsplit(self.path).path
            if path.endswith(("/", ".html")):
                refresh()
                if state["error"]:
                    return self.send_build_error()
            super().do_GET()

        def send_head(self):
            # Safari only plays video when the server supports byte ranges.
            rng = re.match(r"bytes=(\d*)-(\d*)$", self.headers.get("Range", "").strip())
            path = self.translate_path(self.path)
            if not rng or not os.path.isfile(path):
                return super().send_head()
            size = os.path.getsize(path)
            first, last = rng.groups()
            if first:
                start, end = int(first), min(int(last) if last else size - 1, size - 1)
            else:
                start, end = max(0, size - int(last or 0)), size - 1
            if start > end:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{size}")
                self.end_headers()
                return None
            with open(path, "rb") as f:
                f.seek(start)
                data = f.read(end - start + 1)
            self.send_response(206)
            self.send_header("Content-Type", self.guess_type(path))
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            return io.BytesIO(data)

        def send_error(self, code, message=None, explain=None):
            page = os.path.join(DIST_DIR, "404.html")
            if code != 404 or not os.path.isfile(page):
                return super().send_error(code, message, explain)
            with open(page, "rb") as f:
                body = f.read()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)

        def send_build_error(self):
            body = (
                "<!doctype html><meta charset='utf-8'><title>Build error</title>"
                "<body style='font:16px/1.5 system-ui;margin:48px;max-width:720px'>"
                "<h1 style='font-size:20px'>The site couldn't build</h1>"
                f"<pre style='white-space:pre-wrap;font:inherit'>{esc(state['error'])}</pre>"
                "<p>Fix it, save, and refresh this page.</p>"
            ).encode("utf-8")
            self.send_response(500)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            self.send_header("Accept-Ranges", "bytes")
            super().end_headers()

        def log_message(self, *args):
            pass

    httpd = None
    for candidate in range(port, port + 20):
        if port_in_use(candidate):
            continue
        try:
            httpd = ThreadingHTTPServer(("127.0.0.1", candidate), Handler)
            break
        except OSError:
            continue
    if httpd is None:
        sys.exit(f"Ports {port}-{port + 19} are busy. Try: python3 build.py serve --port 9000")
    state["url"] = f"http://localhost:{httpd.server_port}"
    refresh()
    print(f"\nServing at {state['url']}")
    print("Edit content/, templates/, or assets/, then refresh the browser. Ctrl+C to stop.\n")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


def main():
    parser = argparse.ArgumentParser(description="Build the portfolio into dist/.")
    parser.add_argument("command", nargs="?", choices=["build", "serve", "images", "lock"],
                        default="build")
    parser.add_argument("slug", nargs="?", help="lock: the project to seal")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--local-url", help=argparse.SUPPRESS)  # serve: a build in a fresh Python
    args = parser.parse_args()
    if args.command == "serve":
        serve(args.port)
        return
    if args.command == "images":
        make_small_copies()
        return
    if args.command == "lock":
        if not args.slug:
            sys.exit("Which project? python3 build.py lock <slug>")
        lock_project(args.slug)
        return
    try:
        build(args.local_url)
    except BuildError as e:
        sys.exit(f"Build failed: {e}")


if __name__ == "__main__":
    main()
