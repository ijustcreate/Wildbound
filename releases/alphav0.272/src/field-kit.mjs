import {libraryTransferAllowed} from './library-loans.mjs';
import {boardMarkerEnabled,setBoardMarkerEnabled} from './board-marker-setting.mjs';
import {getGamepads} from './gamepads.mjs';
import { PAD_NAMES, KEYS, CONTROLLER_NAMES, renderPlayerMappings, controllerButtonNames, controllerMenuButtons } from "./controls.mjs";
import { ITEMS, SLOTS, give, take, equip, itemStats } from "./items.mjs";
import { drawItem } from "./item-art.mjs";
import { drawPlayer, directionVector } from "./player-motion.mjs";
import {skillAvailable,trainSkill} from './field-skills.mjs';
import {trainingPoints} from './training-points.mjs';
import {hasSetSkill,setProgress} from './items.mjs';
import {companionReserve,tamePet} from './hunter-pets.mjs';
import {openPetCare} from './hunter-pet-ui.mjs';
import { knownWeaponCombos, weaponComboCatalog } from './weapon-combo-discovery.mjs';
import { appearanceControls, DEFAULT_APPEARANCE } from "./appearance.mjs";
import { playControlIcon } from './play-chrome-icons.mjs';
import {
  SYMBOLS,
  BOONS,
  SKILLS,
  RECIPES,
  initializeField,
  protectedItem,
  allContainers,
  searchStorage,
  transferBatch,
  sortContainer,
  craft,
  applyLoadout,
  compareItem,
  choosePath,
  regroup,
} from "./field-systems.mjs";

const node = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
const FIELD_TABS = ["Craft", "Skills", "Combos", "Controls"];
const FIELD_CHAPTERS = {
  Craft: ["I", "Crafting", "Turn the things you find into useful supplies and equipment."],
  Skills: ["II", "Skills", "Practice the arts of survival, exploration and combat."],
  Combos: ["III", "Combos", "Record discoveries and uncover unexpected techniques."],
  Controls: ["IV", "Controls", "A traveler’s reference for moving, adventuring and managing gear."],
};
export class FieldKit {
  constructor({ game, profiles, metrics, mapping, onPause, onResume }) {
    Object.assign(this, {
      game,
      profiles,
      metrics,
      mapping,
      onPause,
      onResume,
    });
    this.marked = new Map();
    this.tab = "Craft";
    this.page = 0;
    this.filter = "All";
    this.query = "";
    this.container = 0;
    this.direction = 0;
    this.pose = "idle";
    this.dialog = node("dialog", null, "field-kit");
    this.dialog.id = "field-kit-dialog";
    window.addEventListener('resize', () => this.placeCardTooltip?.());
    document.body.append(this.dialog);
    this.dialog.oncancel = (e) => {
      e.preventDefault();
      this.close();
    };
    this.dialog.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.close();
      }
      if (
        (e.key === "ArrowUp" || e.key === "ArrowDown") &&
        !["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)
      ) {
        e.preventDefault();
        this.moveFocus(e.key === "ArrowDown" ? 1 : -1);
      }
    });
    this.button = node("button", null, "field-open");
    this.button.type = 'button';
    this.button.title = 'Field Guide · G / R3';
    this.button.setAttribute('aria-label', 'Field Guide');
    this.button.setAttribute('aria-keyshortcuts', 'G');
    this.button.setAttribute('aria-haspopup', 'dialog');
    this.button.setAttribute('aria-controls', 'field-kit-dialog');
    this.button.append(playControlIcon('journal'));
    this.button.onclick = () => this.open();
    document.getElementById("play").append(this.button);
    this.status = node("div", null, "field-status");
    this.status.setAttribute("aria-live", "polite");
    document.getElementById("play").append(this.status);
    this.statusObserver=new ResizeObserver(()=>{
      document.getElementById('play').style.setProperty('--event-top',(this.status.offsetTop+this.status.offsetHeight+12)+'px');
    });
    this.statusObserver.observe(this.status);
  }
  open(player) {
    if (this.dialog.open || document.querySelector("dialog[open]")) return;
    this.player = player || this.game().players.find(p=>this.game().realm&&p.id===this.game().realmViewerId) || this.game().players[0];
    if (!this.player) return;
    this.dialog.dataset.ownerDevice=this.player.device;
    initializeField(this.player);
    this.page = 0;
    this.onPause();
    this.render();
    this.dialog.showModal();
    this.dialog.querySelector("button")?.focus();
  }
  openBackups(device = "keyboard") {
    if (!this.dialog.open) {
      this.dialog.dataset.ownerDevice = device;
      this.onPause();
      this.backupsOpen = true;
      this.notice = "";
      this.render();
      this.dialog.showModal();
    } else {
      this.backupsFromField = true;
      this.backupsOpen = true;
      this.notice = "";
      this.render();
    }
    this.dialog.querySelector("button")?.focus();
  }
  close() {
    this.hideCardTooltip();
    if (this.backupsFromField) {
      this.backupsFromField = this.backupsOpen = false;
      this.notice = "";
      this.render();
      this.dialog.querySelector('[data-focus="close"]')?.focus();
      return;
    }
    this.backupsOpen = false;
    this.dialog.close();
    this.onResume();
  }
  moveFocus(step) {
    const nodes = [
      ...this.dialog.querySelectorAll("button:not(:disabled),select,input,summary"),
    ].filter((n) => n.getClientRects().length);
    nodes[
      (nodes.indexOf(document.activeElement) + step + nodes.length) %
        nodes.length
    ]?.focus();
  }
  selectTab(tab, focusBody = false) {
    this.tab = tab;
    this.page = 0;
    this.notice = "";
    if (this.body) this.body.scrollTop = 0;
    this.render();
    if (focusBody) this.body.querySelector("button:not(:disabled),select,summary")?.focus();
  }
  cycleTab(step) {
    const next = (FIELD_TABS.indexOf(this.tab) + step + FIELD_TABS.length) % FIELD_TABS.length;
    this.selectTab(FIELD_TABS[next], true);
  }
  action(text, fn, parent = this.body) {
    const b = node("button", text);
    b.type = "button";
    b.dataset.focus = text;
    b.onclick = async () => {
      try {
        const result = await fn();
        if (result) this.notice = result;
        if (!this.backupsOpen && !this.recovering && !text.toLowerCase().includes("recover"))
          this.game().persist();
      } catch (e) {
        this.notice = e.message;
      }
      this.render();
    };
    parent.append(b);
    return b;
  }
  select(label, values, value, fn, parent = this.body) {
    const l = node("label", label),
      s = node("select");
    for (const [v, t] of values) s.append(new Option(t, v));
    s.value = value;
    s.dataset.focus = label;
    s.onchange = () => {
      fn(s.value);
      this.render();
    };
    l.append(s);
    parent.append(l);
    return s;
  }
  render() {
    this.dialog.classList.toggle("field-guide-book", !this.backupsOpen);
    this.dialog.classList.toggle("skills-open", this.tab === "Skills" && !this.backupsOpen);
    if (this.backupsOpen) {
      this.renderBackups();
      return;
    }
    this.hideCardTooltip();
    const focused = document.activeElement?.dataset.focus;
    const scroll = this.body?.scrollTop || 0;
    const g = this.game(),
      p = this.player,
      f = initializeField(p);
    const names = controllerButtonNames(p.controllerFamily || 'generic');
    const keyboard = p.device === 'keyboard';
    this.dialog.replaceChildren();
    const header = node("header");
    header.append(
      node("span", "FIELD GUIDE", "eyebrow"),
      node("h2", p.name),
    );
    const pad = Array.from(getGamepads() || []).find(pad => pad && p.device === 'pad:' + pad.index);
    const {confirm, back} = controllerMenuButtons(pad || p.controllerFamily || 'generic');
    const close = node("button", `Close · ${keyboard ? 'Esc' : names[back]}`);
    close.dataset.focus = "close";
    close.onclick = () => this.close();
    header.append(close);
    this.dialog.append(header);
    const nav = node("nav");
    nav.setAttribute('aria-label', 'Field Guide chapters');
    for (const tab of FIELD_TABS) {
      const b = node("button");
      b.append(node("span", FIELD_CHAPTERS[tab][0] + " · ", "field-guide-roman"), node("span", tab));
      b.dataset.focus = "tab:" + tab;
      b.classList.toggle("active", tab === this.tab);
      b.classList.toggle("selected", tab === this.tab);
      b.setAttribute('aria-pressed', String(tab === this.tab));
      b.onclick = () => this.selectTab(tab);
      nav.append(b);
    }
    const spread = node("div", null, "field-guide-spread");
    const leaf = node("aside", null, "field-guide-index");
    const [roman, title, description] = FIELD_CHAPTERS[this.tab];
    const emblem = node("div", null, "field-guide-emblem");
    emblem.append(playControlIcon("journal"));
    leaf.append(emblem, node("span", "THE LIVING BOARD", "field-guide-imprint"),
      node("h2", "Field Guide", "field-guide-title"), node("p", "For " + p.name, "field-guide-owner"),
      nav, node("p", description, "field-guide-description"));
    const page = node("article", null, "field-guide-page");
    page.append(node("span", "CHAPTER " + roman, "field-guide-chapter"), node("h2", title, "field-guide-heading"));
    this.body = node("section", null, "field-body");
    page.append(this.body);
    spread.append(leaf, page);
    this.dialog.append(spread);
    if (this.tab === "Craft") this.crafting(g, p, f);
    if (this.tab === "Skills") this.skills(g, p, f);
    if (this.tab === "Combos") this.comboGuide(p);
    if (this.tab === "Controls") this.controlGuide();
    const footer = node("footer");
    const help = keyboard
      ? '↑ / ↓: focus · Enter: select · Esc: close'
      : `${names[4]} / ${names[5]}: change tab · D-pad: focus · ${names[confirm]}: select · ${names[back]}: close`;
    footer.append(
      node(
        "p",
        this.notice || help,
        "field-notice",
      ),
    );
    this.dialog.append(footer);
    this.body.scrollTop = scroll;
    if (focused)
      [...this.dialog.querySelectorAll("[data-focus]")]
        .find((b) => b.dataset.focus === focused)
        ?.focus({ preventScroll: true });
  }
  controlGuide() {
    const source = document.getElementById("game-hint");
    if (!source) return;
    const content = source.cloneNode(true);
    content.className = "field-guide-controls";
    content.removeAttribute("id");
    for (const item of content.querySelectorAll("[id]")) {
      item.classList.add(item.id); item.removeAttribute("id"); item.removeAttribute("aria-labelledby");
    }
    const groups = content.querySelector(".game-control-groups");
    groups?.replaceChildren();
    const families = [...new Set(this.game().players.map(p => p.device === "keyboard" ? "keyboard" : p.controllerFamily || "generic"))];
    const actions = [["move","Move"],["aim","Aim"],["attack","Attack"],["interact","Interact"],["jump","Jump"],["dodge","Dodge"],["inventory","Inventory"],["field","Field Guide"],["board","Board"],["map","Map"]];
    for (const family of families) {
      const keyboard = family === "keyboard", section = node("section"), list = node("dl");
      section.append(node("h3", keyboard ? "Keyboard & mouse" : CONTROLLER_NAMES[family] || "Controller"), list);
      const names = controllerButtonNames(family);
      for (const [action,label] of actions) {
        const binding = action === "move" ? (keyboard ? "WASD / arrows" : "Left stick") : action === "aim" ? (keyboard ? "Mouse" : "Right stick") : keyboard ? KEYS[action] : names[this.mapping[action]] || "Button " + this.mapping[action];
        list.append(node("dt",label),node("dd",binding));
      }
      groups?.append(section);
    }
    this.body.append(content);
  }
  comboGuide(player) {
    const profile = this.profiles.data?.heroes?.find(hero => hero.id === player.profileId);
    const known = new Set(knownWeaponCombos(player, profile));
    const entries = Object.entries(weaponComboCatalog);
    this.body.append(node('p', `${known.size} of ${entries.length} discovered${known.size?'':' · Try shooting an arrow through a lit campfire.'}`, 'field-combo-count'));

    const list = node('div', null, 'field-combo-list');
    for (const [number,[id, combo]] of entries.entries()) {
      const discovered = known.has(id);
      const entry = node('details', null, 'field-combo-entry');
      entry.dataset.combo = id;
      const summary = node('summary');
      summary.dataset.focus = `combo:${id}`;

      const icon = node('span', discovered ? null : '?', 'field-combo-icon');
      icon.setAttribute('aria-hidden', 'true');
      if (discovered) {
        const canvas = node('canvas');
        canvas.width = canvas.height = 24;
        drawItem(canvas.getContext('2d'), combo.icon, 12, 12, 24);
        icon.append(canvas);
      }
      summary.append(icon, node('strong', discovered ? combo.name : 'Undiscovered #'+(number+1)),
        node('span', discovered ? 'Technique' : 'Hint', 'field-combo-label'));
      entry.append(summary, node('p', discovered ? combo.how : combo.hint));
      list.append(entry);
    }
    this.body.append(list);
  }
  hideCardTooltip() {
    if (this.cardTooltip?.matches(':popover-open')) this.cardTooltip.hidePopover();
    this.cardTooltip = null;
    this.placeCardTooltip = null;
  }
  cardTooltipFor(card, head, detail, key) {
    detail.classList.add('field-card-tooltip');
    detail.id = `field-tooltip-${key}`;
    detail.setAttribute('popover', 'manual');
    detail.setAttribute('role', 'group');
    detail.setAttribute('aria-label', `${head.textContent} details`);
    head.removeAttribute('aria-expanded');
    head.setAttribute('aria-describedby', detail.id);
    head.dataset.focus = key;
    let hovered = false;
    const place = () => {
      if (!detail.matches(':popover-open')) return;
      const anchor = head.getBoundingClientRect(), box = detail.getBoundingClientRect();
      const gap = 8, edge = 10;
      const below = anchor.bottom + gap;
      const top = below + box.height <= innerHeight - edge ? below : Math.max(edge, anchor.top - gap - box.height);
      detail.style.left = `${Math.max(edge, Math.min(anchor.left, innerWidth - box.width - edge))}px`;
      detail.style.top = `${top}px`;
    };
    const show = () => {
      if (!this.dialog.open) return;
      if (this.cardTooltip !== detail) this.hideCardTooltip();
      this.cardTooltip = detail;
      this.placeCardTooltip = place;
      if (!detail.matches(':popover-open')) detail.showPopover();
      place();
    };
    const leave = () => queueMicrotask(() => {
      if (!hovered && !card.contains(document.activeElement) && this.cardTooltip === detail) this.hideCardTooltip();
    });
    // The top-layer popover stays outside the grid's layout and scrolling clip.
    card.addEventListener('pointerenter', () => { hovered = true; show(); });
    card.addEventListener('pointerleave', () => { hovered = false; leave(); });
    card.addEventListener('focusin', show);
    card.addEventListener('focusout', leave);
    head.onclick = show;
    this.body.addEventListener('scroll', place, { passive: true });
    card.append(head, detail);
  }
  trail(g, p, f) {
    this.body.append(
      node(
        "p",
        `${g.enemies.filter((e) => e.hp > 0).length} creatures · ${g.current?.name || "First hits establish order"} · ${p.progress}/48 spaces`,
      ),
    );
    this.body.append(
      node(
        "p",
        "Rolling with creatures alive earns 2 gold. New encounters can overlap while the jungle is still dangerous.",
      ),
    );
    for(const hunter of g.enemies.filter(e=>e.kind==='hunter'&&e.night?.objective?.status==='active'))
      this.body.append(node('p',`Hunter pursuit · ${Math.ceil(120-hunter.night.objective.elapsed)}s remaining · defeat him or survive in the world · 20 gold each`,'field-card'));
    if (g.objective)
      this.body.append(
        node(
          "p",
          `${g.objective.done ? "✓ " : ""}${g.objective.name} · ${Math.floor(g.objective.progress)}/${g.objective.target} · reward: 10 gold each`,
          "field-card",
        ),
      );
    if (f.choice) {
      this.body.append(node("h3", "The board offers a path"));
      for (const [id, title] of [
        ["supplies", "Restock · a tonic"],
        ["treasure", "Challenge · clear a trial for an Amber charm"],
        ["curse", "Bargain · 20 gold, +15% damage taken"],
      ])
        this.action(title, () => choosePath(g, p, id));
    }
    if (f.boonReady && !f.boon) {
      this.body.append(node("h3", "Choose an expedition boon"));
      for (const b of BOONS)
        this.action(`${b.name} · ${b.detail}`, () => {
          f.boon = b.id;
          f.boonReady = false;
          return `${b.name} chosen until the next expedition.`;
        });
    }
    if (f.boon)
      this.body.append(
        node("p", `Boon: ${BOONS.find((b) => b.id === f.boon)?.name}`),
      );
    this.action("Regroup safely", () => regroup(g, p));
    this.body.append(
      node(
        "p",
        "Rescue: hold Interact near a downed friend. Hold Block + Interact while moving to drag them out of danger.",
        "subtle",
      ),
    );
    if (g.debrief) {
      this.body.append(node("h3", "Last expedition"));
      for (const entry of g.debrief)
        this.body.append(
          node(
            "p",
            `${entry.name} · ${entry.rescues || 0} rescues · ${Math.round(entry.damagePrevented || 0)} damage blocked · ${entry.trapsPlaced || 0} traps · ${entry.boldRolls || 0} bold rolls · ${entry.explored || 0} tiles explored`,
            "field-card",
          ),
        );
    }
  }
  storage(g, p, f) {
    const containers = allContainers(g, p),
      c = containers[this.container] || containers[0];
    this.body.append(
      node(
        "p",
        "Mark items, choose a destination, then Move marked here. Locks protect every copy of that item type.",
        "subtle",
      ),
    );
    this.select(
      "Container",
      containers.map((c, i) => [
        String(i),
        `${c.name} · ${c.list.filter(Boolean).length}${Number.isFinite(c.capacity) ? "/" + c.capacity : ""}`,
      ]),
      String(this.container),
      (v) => {
        this.container = +v;
        this.page = 0;
      },
    );
    this.select(
      "Category",
      ["All", "Equipment", "Supplies", "Materials", "Relics"].map((v) => [
        v,
        v,
      ]),
      this.filter,
      (v) => {
        this.filter = v;
        this.page = 0;
      },
    );
    const label = node("label", "Search all storage"),
      input = node("input");
    input.value = this.query;
    input.dataset.focus = "search";
    input.placeholder = "Name, rarity or stat";
    input.onchange = () => {
      this.query = input.value;
      this.page = 0;
      this.render();
    };
    label.append(input);
    this.body.append(label);
    const found = searchStorage(g, p, this.query, this.filter).filter(
        (r) => this.query || r.list === c.list,
      ),
      pages = Math.max(1, Math.ceil(found.length / 6));
    this.page = Math.min(this.page, pages - 1);
    const list = node("div", null, "field-items");
    for (const row of found.slice(this.page * 6, this.page * 6 + 6)) {
      const card = node("article", null, "field-item"),
        icon = node("canvas");
      icon.width = icon.height = 24;
      drawItem(icon.getContext("2d"), row.item.type, 12, 12, 24);
      card.append(
        icon,
        node(
          "strong",
          `${protectedItem(p, row.item.type) ? "◆ " : ""}${ITEMS[row.item.type].name} ×${row.item.qty}`,
        ),
        node(
          "small",
          `${row.name} · ${itemStats(row.item.type)} · ${compareItem(p, row.item.type)}`,
        ),
      );
      const markKey = row.name + ":" + row.index;
      this.action(
        this.marked.has(markKey) ? "Unmark" : "Mark",
        () => {
          if (this.marked.has(markKey)) this.marked.delete(markKey);
          else this.marked.set(markKey, row);
        },
        card,
      );
      this.action(
        protectedItem(p, row.item.type) ? "Unlock" : "Lock",
        () => {
          f.favorites = protectedItem(p, row.item.type)
            ? f.favorites.filter((t) => t !== row.item.type)
            : [...f.favorites, row.item.type];
          return "Item protection updated for this item type.";
        },
        card,
      );
      if (row.list !== p.inventory)
        this.action(
          "Take",
          () =>
            transferBatch(p, row.list, p.inventory, 24, (i) => i === row.item),
          card,
        );
      else if (this.container !== 0)
        this.action(
          "Store",
          () =>
            transferBatch(
              p,
              p.inventory,
              c.list,
              c.capacity,
              (i) => i === row.item,
            ),
          card,
        );
      list.append(card);
    }
    this.body.append(list);
    const pager = node("div", null, "field-actions");
    this.action(
      "Previous",
      () => {
        this.page = Math.max(0, this.page - 1);
      },
      pager,
    );
    pager.append(node("span", `${this.page + 1} / ${pages}`));
    this.action(
      "Next",
      () => {
        this.page = Math.min(pages - 1, this.page + 1);
      },
      pager,
    );
    this.body.append(pager);
    const actions = node("div", null, "field-actions");
    this.action(
      "Move marked here",
      () => {
        let n = 0;
        for (const row of this.marked.values()) {
          if (
            row.list !== c.list &&
            row.list.includes(row.item) &&
            !protectedItem(p, row.item.type) &&
            libraryTransferAllowed(p,row.item,row.list,c.list) &&
            give(c.list, row.item.type, row.item.qty, c.capacity,row.item)
          ) {
            row.list[row.list.indexOf(row.item)] = null;
            n++;
          }
        }
        this.marked.clear();
        return `${n} marked stacks moved. Items that could not fit remain at their source.`;
      },
      actions,
    );
    this.action(
      "Sort this container",
      () => {
        sortContainer(c.list);
        return "Sorted by category and name.";
      },
      actions,
    );
    if (c.list !== p.inventory) {
      this.action(
        "Deposit matching",
        () =>
          transferBatch(p, p.inventory, c.list, c.capacity, (item) =>
            c.list.some((i) => i?.type === item.type),
          ),
        actions,
      );
      this.action(
        "Deposit category",
        () =>
          transferBatch(
            p,
            p.inventory,
            c.list,
            c.capacity,
            (item) =>
              this.filter === "All" ||
              searchStorage(g, p, "", this.filter).some((r) => r.item === item),
          ),
        actions,
      );
      this.action(
        "Take category",
        () =>
          transferBatch(
            p,
            c.list,
            p.inventory,
            24,
            (item) =>
              this.filter === "All" ||
              searchStorage(g, p, "", this.filter).some((r) => r.item === item),
          ),
        actions,
      );
    }
    this.body.append(actions);
    this.select(
      "Guest access to my chests",
      [
        ["owner", "Owner only"],
        ["deposit", "Guests may deposit"],
        ["shared", "Party may take and deposit"],
      ],
      f.access,
      (v) => {
        f.access = v;
        g.persist();
      },
    );
    this.body.append(node("h3", "Loadouts"));
    for (let i = 0; i < 3; i++) {
      const row = node("div", null, "field-actions");
      this.action(
        `Save set ${i + 1}`,
        () => {
          f.loadouts[i] = { name: `Set ${i + 1}`, gear: { ...p.equipment } };
          return "Loadout saved.";
        },
        row,
      );
      this.action(
        `Equip ${f.loadouts[i]?.name || "set " + (i + 1)}`,
        () => applyLoadout(g, p, i),
        row,
      );
      this.body.append(row);
    }
  }
  crafting(g, p, f) {
    this.select(
      "Trap mode",
      [
        ["snare", "Snare · capture"],
        ["slow", "Bramble · slow an area"],
        ["lure", "Lure · draw nearby hunters"],
        ["interrupt", "Flash · interrupt an attack"],
      ],
      f.trap,
      (v) => {
        if(g.remoteAuthoritative){g.serverAction(p,'trapMode',v).then(message=>{this.notice=message;this.render();}).catch(error=>{this.notice=error.message;this.render();});return;}
        f.trap = v;
        g.persist();
      },
    );
    this.body.append(
      node(
        "p",
        "All modes consume one snare trap. Craft supplies from harvested materials.",
      ),
    );
    const recipeGrid=node('div',null,'field-bento-grid field-recipe-grid');
    for (const r of RECIPES) {
      if(r.unlock&&!p.field?.recipes?.[r.unlock])continue;
      const card = node("article", null, "field-card field-bento-card field-recipe-card"),
        icon = node("canvas");
      icon.width = icon.height = 24;
      drawItem(icon.getContext("2d"), r.output, 12, 12, 24);
      const missing=Object.entries(r.ingredients).find(([type,qty])=>p.inventory.reduce((sum,item)=>sum+(item?.type===type?(item.qty||1):0),0)<qty);
      const materialsAvailable=!missing;
      const draft=structuredClone(p.inventory);
      if(materialsAvailable)for(const [type,qty] of Object.entries(r.ingredients))take(draft,type,qty);
      const outputFits=materialsAvailable&&give(draft,r.output,r.qty);
      card.classList.add(outputFits?'is-craftable':'is-unavailable');
      const head=node('button',null,'field-card-select');head.setAttribute('aria-expanded','false');head.append(icon,node('span',r.name),node('small',outputFits?'Ready to craft':materialsAvailable?'Backpack full':'Needs '+(ITEMS[missing[0]]?.name||missing[0]),outputFits?'is-ready':'is-missing'));
      const detail=node('div',null,'field-expanded-detail');
      detail.append(node('p',`${ITEMS[r.output]?.description||r.name} · Makes ${r.qty} ${ITEMS[r.output]?.name||r.output}.`,'field-expanded-copy'));
      detail.append(node('p','Crafting consumes the listed ingredients from this backpack; the result is placed back into your inventory.','field-skill-instruction'));
      const requirements=node('ul',null,'field-requirements');
      for(const [type,qty] of Object.entries(r.ingredients)){
        const have=p.inventory.reduce((sum,item)=>sum+(item?.type===type?(item.qty||1):0),0);
        requirements.append(node('li',`${ITEMS[type]?.name||type} · ${have}/${qty}`,have>=qty?'ingredient-owned':'ingredient-missing'));
      }
      detail.append(requirements);
      const button=this.action(outputFits?'Craft':materialsAvailable?'Make backpack space':'Missing materials',async()=>{g.onSound?.('craftStart',p);const result=g.remoteAuthoritative?await g.serverAction(p,'craft',r.id):craft(p,r.id);if(typeof result==='string'&&result.endsWith(' crafted.'))g.onSound?.('craftComplete',p);else if(result)g.onSound?.('menuError',p);return result;},detail);button.disabled=!outputFits;button.classList.add('field-craft-action');
      this.cardTooltipFor(card,head,detail,`recipe:${r.id}`);recipeGrid.append(card);
    }
    this.body.append(recipeGrid);
    this.action("Deploy barricade · lasts 30 seconds", () => {
      if(g.remoteAuthoritative)return g.serverAction(p,'deployBarricade');
      if (p.room || p.hp <= 0 || g.openingBoard)
        return "Deploy in an active expedition.";
      const x = p.x + p.faceX * 60,
        y = p.y + p.faceY * 60;
      if (
        g.blocked(x, y, 24) ||
        g.players.some((q) => Math.hypot(q.x - x, q.y - y) < 40)
      )
        return "Find clear ground in front of you.";
      if (!take(p.inventory, "barricade")) return "Craft a barricade first.";
      (g.barricades ||= []).push({ x, y, life: 30 });
      g.onSound?.('buildPlace',p);
      return "Barricade placed.";
    });
  }
  skills(g, p, f) {
    const skillGrid=node('div',null,'field-bento-grid field-skill-grid');
    const ranger=node('article',null,'field-card field-bento-card field-skill-card is-expanded');
    const rangerHead=node('button',null,'field-card-select');rangerHead.setAttribute('aria-expanded','true');
    const rangerIcon=node('span','♧','field-skill-icon');rangerHead.append(rangerIcon,node('span','Ranger · Tame companion'),node('small',hasSetSkill(p,'tame_pet')?'Unlocked':'Ranger '+setProgress(p,'ranger').count+'/5 equipped',hasSetSkill(p,'tame_pet')?'is-ready':'is-missing'));
    const rangerDetail=node('div',null,'field-expanded-detail');rangerDetail.append(node('p','Wear all five Ranger pieces, approach a lion, wolf, bat, panther, or tiger, then press R / RB. Your one companion stays after removing the gear.','field-expanded-copy'));
    const tame=this.action('Tame nearby animal',()=>{if(g.remoteAuthoritative)return g.serverAction(p,'tamePet');tamePet(g,p);return 'Use R / RB while near a wild animal.';},rangerDetail);tame.disabled=!hasSetSkill(p,'tame_pet')||!!p.hunterPet;
    if(p.hunterPet||companionReserve(p).length)this.action('Companion care',()=>{openPetCare(g,p);return '';},rangerDetail);ranger.classList.remove('is-expanded');this.cardTooltipFor(ranger,rangerHead,rangerDetail,'skill:ranger');skillGrid.append(ranger);
    const level = p.level || 1, xp = p.xp || 0, target = level * 50;
    const overview = node('div', null, 'skill-overview');
    const points = node('div', null, 'skill-points');
    points.append(node('strong', String(trainingPoints(p))), node('span', 'Training points'));
    points.title = 'Earn one training point per level.';
    const experience = node('div', null, 'skill-experience');
    const meter = node('progress');
    meter.max = target;
    meter.value = xp;
    meter.setAttribute('aria-label', 'Experience toward next level');
    experience.append(node('strong', `Level ${level}`), node('span', `${Math.max(0, target - xp)} XP to next level`), meter);
    overview.append(points, experience);
    this.body.append(overview);
    const skillIcons={long_jump:'boots',quick_revive:'potion',pack_mule:'crafting_bag',scavenger:'bone_shard',steady_hand:'arrow'};
    for (const s of SKILLS) {
      const rank = f.skills?.[s.id] || 0;
      const card = node("article", null, "field-card field-bento-card field-skill-card"),icon=node('canvas');icon.width=icon.height=32;if(s.id!=='second_wind')drawItem(icon.getContext('2d'),skillIcons[s.id]||'potion',16,16,32);
      if(s.id==='second_wind'){const c=icon.getContext('2d');c.clearRect(0,0,32,32);c.fillStyle='#6a3026';c.fillRect(8,2,16,28);c.fillRect(2,8,28,16);c.fillStyle='#fff6cc';c.fillRect(10,4,12,24);c.fillRect(4,10,24,12);c.fillStyle='#26704c';c.fillRect(13,9,6,14);c.fillRect(9,13,14,6);}
      const head=node('button',null,'field-card-select');head.setAttribute('aria-expanded','false');head.append(icon,node('span',s.id==='pack_mule'?s.name+' · +4 stacks':s.name),node('small',`${rank}/${s.max} ranks`));
      const detail=node('div',null,'field-expanded-detail');detail.append(node('p',s.detail,'field-expanded-copy'));
      const unlocked=skillAvailable(p,s.id);
      detail.append(node('p',!unlocked?'Find this skill scroll on a defeated boss to unlock training.':rank>=s.max?'Fully mastered.':'Train to improve this skill; training spends one point.','field-skill-instruction'));
      const status = head.querySelector('small');
      status.textContent = !unlocked ? `Scroll required · ${rank}/${s.max}` : rank >= s.max ? `Mastered · ${rank}/${s.max}` : `Rank ${rank}/${s.max}`;
      if (unlocked) card.classList.add('skill-learned');
      const canTrain=unlocked&&rank<s.max&&trainingPoints(p)>=1;
      const button = this.action(!unlocked ? 'Find skill scroll' : rank >= s.max ? 'Mastered' : canTrain?'Train · 1 point':'Need 1 Training Point', () => trainSkill(p,s.id), detail);
      button.disabled = !canTrain;
      this.cardTooltipFor(card,head,detail,`skill:${s.id}`);skillGrid.append(card);
    }
    this.body.append(skillGrid);
  }
  look(g, p, f) {
    const preview = node("canvas", null, "field-preview");
    preview.width = 300;
    preview.height = 220;
    this.body.append(preview);
    this.preview = preview;
    this.select(
      "Facing",
      Array.from({ length: 8 }, (_, i) => [
        String(i),
        [
          "South",
          "Southwest",
          "West",
          "Northwest",
          "North",
          "Northeast",
          "East",
          "Southeast",
        ][i],
      ]),
      String(this.direction),
      (v) => (this.direction = +v),
    );
    this.select(
      "Pose",
      ["idle", "run", "slash", "block"].map((v) => [v, v]),
      this.pose,
      (v) => (this.pose = v),
    );
    p.appearance ||= structuredClone(DEFAULT_APPEARANCE);
    const controls = node("div", null, "look-controls");
    appearanceControls(controls, p.appearance, () => g.persist());
    this.body.append(controls);
    this.select(
      "Party symbol",
      SYMBOLS.map((v) => [v, v]),
      f.symbol,
      (v) => {
        f.symbol = v;
        g.persist();
      },
    );
    this.select(
      "Helmet",
      [
        ["show", "Visible"],
        ["hide", "Hidden"],
      ],
      f.cosmetics.hideHelmet ? "hide" : "show",
      (v) => {
        f.cosmetics.hideHelmet = v === "hide";
        g.persist();
      },
    );
    this.select(
      "Equipment dye",
      [
        ["", "Original"],
        ["#39745b", "Jungle"],
        ["#8c5368", "Berry"],
        ["#557699", "River"],
        ["#a58b54", "Sand"],
        ["#6d5d8c", "Amethyst"],
      ],
      f.cosmetics.dye || "",
      (v) => {
        f.cosmetics.dye = v;
        g.persist();
      },
    );
    this.select(
      "Stowed weapons",
      [
        ["off", "Always in hand"],
        ["on", "Sheathe while idle"],
      ],
      f.cosmetics.stow ? "on" : "off",
      (v) => {
        f.cosmetics.stow = v === "on";
        g.persist();
      },
    );
    for (const slot of ["head", "chest", "cape"])
      this.select(
        "Cosmetic " + slot,
        [
          ["", "Use equipped appearance"],
          ...Object.entries(ITEMS)
            .filter(
              ([id, d]) =>
                d.slot === slot &&
                allContainers(g, p).some((c) =>
                  c.list.some((i) => i?.type === id),
                ),
            )
            .map(([id, d]) => [id, d.name]),
        ],
        f.cosmetics[slot] || "",
        (v) => {
          f.cosmetics[slot] = v;
          g.persist();
        },
      );
    this.action("Save appearance preset", () => {
      const presets = JSON.parse(
        localStorage.getItem("wildbound-looks") || "[]",
      );
      presets.push(structuredClone(p.appearance));
      localStorage.setItem(
        "wildbound-looks",
        JSON.stringify(presets.slice(-8)),
      );
      return "Appearance saved locally.";
    });
    const presets = JSON.parse(localStorage.getItem("wildbound-looks") || "[]");
    if (presets.length)
      this.select(
        "Saved looks",
        [
          ["", "Choose a preset"],
          ...presets.map((_, i) => [String(i), `Look ${i + 1}`]),
        ],
        "",
        (v) => {
          if (v !== "") {
            p.appearance = structuredClone(presets[+v]);
            g.persist();
          }
        },
      );
  }
  settings(g, p, f) {
    this.select(
      "Interface size",
      [
        ["1", "Standard"],
        ["1.15", "Large"],
        ["1.3", "Couch"],
      ],
      localStorage.getItem("wildbound-ui-scale") || "1",
      (v) => {
        localStorage.setItem("wildbound-ui-scale", v);
        document.documentElement.style.setProperty("--ui-scale", v);
      },
    );
    this.select(
      "Board view",
      [
        ["compact", "Compact"],
        ["expanded", "Expanded"],
      ],
      localStorage.getItem("wildbound-board-size") || "compact",
      (v) => {
        localStorage.setItem("wildbound-board-size", v);
        document.body.dataset.boardSize = v;
      },
    );
    this.select(
      "Event messages",
      [
        ["1", "Instant · 1 second"],
        ["3", "Quick · 3 seconds"],
        ["5", "Short · 5 seconds"],
        ["7", "Brief · 7 seconds"],
        ["12", "Comfortable · 12 seconds"],
        ["20", "Extended · 20 seconds"],
      ],
      localStorage.getItem("wildbound-event-duration") || "5",
      (v) => {
        localStorage.setItem("wildbound-event-duration", v);
        g.eventDuration = +v;
      },
    );
    this.select(
      "Show direction to board",
      [["on", "On"], ["off", "Off"]],
      boardMarkerEnabled ? "on" : "off",
      v => setBoardMarkerEnabled(v === "on"),
    );
    this.select(
      "Performance overlay",
      [
        ["off", "Off"],
        ["on", "Frame timings"],
      ],
      this.metrics.enabled ? "on" : "off",
      (v) => (this.metrics.enabled = v === "on"),
    );
    this.body.append(
      node(
        "p",
        "Timings show mean / 95th percentile over the last 240 samples. Graphics remain pixel sharp.",
      ),
    );
    this.body.append(node("h3", "Controls"));
    const controlsByPlayer = node("div");
    renderPlayerMappings(controlsByPlayer, g, this.mapping);
    this.body.append(controlsByPlayer);
    this.action("Save now", () => {
      g.persist();
      return "Save requested.";
    });
  }
  renderBackups() {
    const focused = document.activeElement?.dataset.focus;
    this.dialog.replaceChildren();
    const header = node("header");
    const back = node("button", this.backupsFromField ? "Back to Field Kit" : "Close");
    back.dataset.focus = "close";
    back.onclick = () => this.close();
    header.append(node("h2", "Save backups"), back);
    this.body = node("section", null, "field-body");
    const status = node("p", this.notice);
    status.setAttribute("role", "status");
    this.dialog.append(header, this.body, status);
    this.backups(this.game());
    if (focused) [...this.dialog.querySelectorAll('[data-focus]')]
      .find(node => node.dataset.focus === focused)?.focus({ preventScroll: true });
  }
  backups(g) {
    this.action("Export character backup", () => {
      const blob = new Blob([JSON.stringify(this.profiles.data, null, 2)], {
          type: "application/json",
        }),
        a = node("a");
      a.href = URL.createObjectURL(blob);
      a.download = "wildbound-characters.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return "Backup exported.";
    });
    const restoreStash = node("input");
    restoreStash.type = "checkbox";
    restoreStash.checked = this.restoreBackupStash ?? !this.profiles.data.sharedStash.length;
    restoreStash.onchange = () => { this.restoreBackupStash = restoreStash.checked; };
    const stashLabel = node("label");
    stashLabel.append(restoreStash, " Restore the backup’s shared stash and replace the current stash");
    this.body.append(stashLabel);
    const file = node("input");
    file.type = "file";
    file.accept = ".json";
    file.setAttribute("aria-label", "Import character backup");
    file.dataset.focus = "import-backup";
    file.onchange = async () => {
      try {
        const selected = file.files[0];
        if (!selected) return;
        file.disabled = true;
        const { added, stashRestored } = await this.profiles.importBackup(
          JSON.parse(await selected.text()), { restoreStash: restoreStash.checked },
        );
        if (stashRestored) g.sharedStash = structuredClone(this.profiles.data.sharedStash);
        this.notice = `Imported ${added} new ${added === 1 ? "character" : "characters"}. Existing heroes were preserved.` +
          (stashRestored ? " Shared stash restored." : "");
      } catch (e) {
        this.notice = "Backup not imported. " + e.message;
      } finally {
        file.value = "";
        file.disabled = false;
        this.render();
      }
    };
    this.body.append(file);
    if (!window.desktop?.restoreBackup) return;
    this.action("Check recovery backups", async () => {
      this.recoveryStatus = await window.desktop.restoreBackup("status");
      return "Choose a backup to recover. Your current files are still active.";
    });
    if (this.recoveryStatus) {
      for (const [kind, name] of [["profiles", "character library"], ["session", "expedition"]]) {
        if (!this.recoveryStatus[kind]) {
          this.body.append(node("p", "No usable " + name + " backup."));
          continue;
        }
        const confirming = this.confirmRecovery === kind;
        this.action((confirming ? "Confirm recovery of " : "Recover ") + name, async () => {
          if (!confirming) {
            this.confirmRecovery = kind;
            return "Confirm to replace the current " + name + " with its previous backup.";
          }
          this.recovering = true;
          try {
            await window.desktop.restoreBackup(kind);
            location.reload();
          } catch (error) {
            this.recovering = false;
            throw error;
          }
        });
      }
    }
  }
  tick(time) {
    this.button.title =
      "Field Kit · G / " +
      (PAD_NAMES[this.mapping.field] || this.mapping.field);
    const g = this.game();
    if (!this.lastStatus || time - this.lastStatus > 0.12) {
      this.lastStatus = time;
      this.status.textContent = [
        g.trainTest
          ? (g.trainTest.persistent?'The Wild Lands · explore on foot or by train':'Railway preview · temporary gear and loot')
          : g.realm
          ? 'Persistent Forest · explore freely'
          : g.current
          ? `${g.current.name} · roll next`
          : g.players.length&&g.players.every(p=>p.progress>=48)
            ? 'Center reached · hold Interact beside the board to call WILDBOUND'
          : g.openingBoard
            ? "Strike the board to begin"
            : "First hits set turn order",
        g.objective && !g.objective.done
          ? `${g.objective.name} ${Math.floor(g.objective.progress)}/${g.objective.target}`
          : "",
        g.players.some((p) => p.field?.choice || p.field?.boonReady)
          ? "Choice available · Field Kit"
          : "",
        g.players.some(
          (q) =>
            q.hp>0 && !q.room &&
            g.players.some(
              (r) => r.hp>0 && !r.room && Math.hypot(q.x - r.x, q.y - r.y) > 650,
            ),
        )
          ? "Party spread out · regroup in Field Kit"
          : "",
        this.profiles.error || g.saveError
          ? "Save failed · open Settings to retry"
          : this.profiles.saving || g.saving
            ? "Saving…"
            : "",
        this.metrics.enabled ? this.metrics.summary() : "",
      ]
        .filter(Boolean)
        .join(" · ");
    }
    if (this.dialog.open && this.tab === "Look" && this.preview?.isConnected) {
      const c = this.preview.getContext("2d");
      c.clearRect(0, 0, 300, 220);
      c.save();
      c.translate(150, 185);
      c.scale(4, 4);
      const [faceX, faceY] = directionVector(this.direction);
      drawPlayer(
        c,
        {
          ...this.player,
          faceX,
          faceY,
          animationAction: this.pose,
          moving: this.pose === "run",
          step: undefined,
          playerFrame: undefined,
          blocking: this.pose === "block",
        },
        time,
      );
      c.restore();
    }
  }
}
