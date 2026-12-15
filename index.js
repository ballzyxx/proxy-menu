/* eslint-disable no-lonely-if */
/* eslint-disable no-shadow */
/* eslint-disable no-undef */
/* eslint-disable no-param-reassign */
String.prototype.clr = function(hexColor) { return `<font color='#${hexColor}'>${this}</font>` ;};
const OPCODES = {
	C_REQUEST_EVENT_MATCHING_TELEPORT: {
		366226: 23975, // GF v92.03
		367078: 38468, // GF v92.04
		367081: 59605, // GF v92.04
		376012: 33555, // TW v100.02
		385362: 64660, // GF v110.02
		384821: 33555, // GF v110.03
		386769: 26653, // GF v112.02
		387400: 36934, // GF v114.02
		387463: 26295 // GF v115.02
	}
};

const moment = require("moment-timezone");
const globalShortcut = global.TeraProxy.GUIMode ? require("electron").globalShortcut : null;
const Vec3 = require("tera-vec3");
const drinkAbnormalities = [48732, 48733, 48734, 48735, 48736, 48737, 48738, 48739, 70251, 70252, 70253, 70254, 70255, 70256];


function addOpcodeAndDefinition(mod, name, version = null, definition = null) {
	if (OPCODES[name] !== undefined && OPCODES[name][mod.dispatch.protocolVersion] !== undefined) {
		mod.dispatch.addOpcode(name, OPCODES[name][mod.dispatch.protocolVersion]);
	}
	if (version !== null && definition !== null) {
		mod.dispatch.addDefinition(name, version, definition);
	}
}

module.exports = function ProxyMenu(mod) {
	
//	mod.dispatch.addDefinition("S_DIALOG", 10, `${__dirname }/S_DIALOG.def`, true);
	
	const cmd = mod.command || mod.require.command;
	const COMMAND = "m";
	const { player } = mod.require.library;
	const keybinds = new Set();
	const path = jsonRequire("path");
	const fs = jsonRequire("fs");
	const NecklaceIDs = [20715, 20716, 20717, 20752];
	const Message2 = "You are wearing the Resource Gathering Amulet!";
	const WhiskerIDs = [206100, 206101, 206102, 206103, 206104, 206105, 206106, 206107, 206108, 206109];
	const Message = "You are wearing a fisherman's moustache!";
	const weather = {
		normal: "acn_aeroset.AERO.SPR_Corruption_AERO",
		snow: "BF_snowBattle_aeroset.AERO.BF_snowBattle_renew_AERO",
		night: "EX_Halloween_T42_AEROSet.AERO.EX_Halloween_Inside_Aeroset",
		dark: "Kubel_Fortress_Pegasus_AERO.AERO.Kubel_Fortress_Pegasus_AERO"
	};
	const liveNpc = new Map();
	const spawnedNpcs = [];
	let lastServerKey = null;
	let lastDialog = null;
	let pendingShop = null;
	let pendingShopTimer = null;
	let shopChain = 0;
	let lastShopSend = null;
	const workingShop = new Map();
	const seenShops = { store: [], sstore: [] };
	const REMOTE_HUB_ZONES = new Set([183, 2800]);
	// Shop types the server only opens for a named NPC that offers that shop:
	// 9 merchant, 49 point store (Vanguard, Crystals, Guardian), 93 delivery (fishing).
	// Banks (26), Bellicarium (50) and medal stores (20) open without one.
	const NPC_BOUND_SHOP_TYPES = new Set([9, 49, 93]);
	// The server answers every shop request with S_REPLY_REQUEST_CONTRACT. Only when it opens the
	// shop does S_REQUEST_CONTRACT follow, within 1 ms. A refused NPC shop almost always means the
	// saved NPC id is out of date: the server gives NPCs new ids when it restarts, and Proxy Menu
	// only learns the new id when that NPC comes into view.
	const SHOP_REPLY_WAIT_MS = 300;
	const SHOP_WARN_GAP_MS = 3000;
	const SHOP_LABELS = {
		store: "Merchant",
		sstore: "Specialty store",
		ssstore: "Magic supplies",
		vstore: "Peddler",
		vng: "Vanguard",
		vgc: "Crystals",
		guard: "Guardian",
		fishstore: "Fishing \"F\"",
		boxfstore: "Fishing \"B\"",
		acraft: "Alchemy",
		scraft: "Smelting",
		pcraft: "Processing",
		ecraft: "Etching",
		fstore: "Cooking",
		jcraft: "Tailoring"
	};
	let shopCheck = null;
	const shopWarnedAt = new Map();
	const CITY_ZONES = new Set([13, 58, 63, 72, 81, 84, 183, 2800]);
	const QUEST_DIALOG_TYPES = new Set([0, 1, 2, 3, 4, 5, 43, 51, 53, 54, 55, 56, 63]);
	const DIALOG_SHOP_BUTTON = { 9: "store" };
	const NPC_USE_RANGE = 400;
	const CLASSIC_STORE_OPTS = [
		{ templateId: 102, huntingZoneId: 2800, _value: 70310 },
		{ templateId: 135, huntingZoneId: 599, _value: 59901 },
		{ templateId: 158, huntingZoneId: 599, _value: 59901 },
		{ templateId: 1001, huntingZoneId: 59, _value: 16059 },
		{ templateId: 1001, huntingZoneId: 60, _value: 16060 },
		{ templateId: 1001, huntingZoneId: 62, _value: 16062 },
		{ templateId: 1001, huntingZoneId: 63, _value: 16063 },
		{ templateId: 1001, huntingZoneId: 72, _value: 16072 },
		{ templateId: 1002, huntingZoneId: 61, _value: 16061 },
		{ templateId: 1002, huntingZoneId: 62, _value: 16062 },
		{ templateId: 1002, huntingZoneId: 67, _value: 16067 },
		{ templateId: 1002, huntingZoneId: 68, _value: 16068 },
		{ templateId: 1002, huntingZoneId: 81, _value: 16081 },
		{ templateId: 1003, huntingZoneId: 59, _value: 16059 },
		{ templateId: 1003, huntingZoneId: 62, _value: 16062 },
		{ templateId: 1003, huntingZoneId: 67, _value: 16067 },
		{ templateId: 1004, huntingZoneId: 61, _value: 16061 },
		{ templateId: 1004, huntingZoneId: 65, _value: 16065 },
		{ templateId: 1015, huntingZoneId: 3051, _value: 2851665 },
		{ templateId: 1020, huntingZoneId: 72, _value: 16072 },
		{ templateId: 1035, huntingZoneId: 203, _value: 16087 },
		{ templateId: 1037, huntingZoneId: 3051, _value: 2851665 },
		{ templateId: 1049, huntingZoneId: 84, _value: 16084 },
		{ templateId: 1055, huntingZoneId: 84, _value: 16084 },
		{ templateId: 1062, huntingZoneId: 84, _value: 16084 },
		{ templateId: 1103, huntingZoneId: 63, _value: 16063 },
		{ templateId: 1124, huntingZoneId: 63, _value: 16063 },
		{ templateId: 1222, huntingZoneId: 3051, _value: 2851665 },
		{ templateId: 1303, huntingZoneId: 3051, _value: 2851665 },
		{ templateId: 2001, huntingZoneId: 183, _value: 70310 },
		{ templateId: 2018, huntingZoneId: 183, _value: 70310 },
		{ templateId: 2019, huntingZoneId: 183, _value: 70310 },
		{ templateId: 2022, huntingZoneId: 58, _value: 58001 },
		{ templateId: 2023, huntingZoneId: 58, _value: 58001 },
		{ templateId: 5001, huntingZoneId: 13, _value: 16091 },
		{ templateId: 5101, huntingZoneId: 13, _value: 16092 },
		{ templateId: 5201, huntingZoneId: 13, _value: 16092 },
		{ templateId: 5301, huntingZoneId: 13, _value: 16092 }
	];
	const CLASSIC_SSTORE_OPTS = [
		{ templateId: 103, huntingZoneId: 2800, _value: 250 },
		{ templateId: 113, huntingZoneId: 2800, _value: 250 },
		{ templateId: 1600, huntingZoneId: 59, _value: 250 },
		{ templateId: 1600, huntingZoneId: 60, _value: 250 },
		{ templateId: 1600, huntingZoneId: 61, _value: 250 },
		{ templateId: 1600, huntingZoneId: 62, _value: 250 },
		{ templateId: 1600, huntingZoneId: 63, _value: 250 },
		{ templateId: 1600, huntingZoneId: 65, _value: 250 },
		{ templateId: 1600, huntingZoneId: 67, _value: 250 },
		{ templateId: 1600, huntingZoneId: 68, _value: 250 },
		{ templateId: 1600, huntingZoneId: 72, _value: 250 },
		{ templateId: 1600, huntingZoneId: 84, _value: 250 },
		{ templateId: 1601, huntingZoneId: 59, _value: 250 },
		{ templateId: 1601, huntingZoneId: 60, _value: 250 },
		{ templateId: 1601, huntingZoneId: 61, _value: 250 },
		{ templateId: 1601, huntingZoneId: 62, _value: 250 },
		{ templateId: 1601, huntingZoneId: 63, _value: 250 },
		{ templateId: 1601, huntingZoneId: 65, _value: 250 },
		{ templateId: 1601, huntingZoneId: 67, _value: 250 },
		{ templateId: 1601, huntingZoneId: 68, _value: 250 },
		{ templateId: 1601, huntingZoneId: 72, _value: 250 },
		{ templateId: 1601, huntingZoneId: 84, _value: 250 },
		{ templateId: 2010, huntingZoneId: 58, _value: 58002 },
		{ templateId: 2014, huntingZoneId: 183, _value: 250 },
		{ templateId: 2109, huntingZoneId: 183, _value: 250 },
		{ templateId: 2110, huntingZoneId: 183, _value: 250 },
		{ templateId: 5004, huntingZoneId: 13, _value: 250 }
	];
	const CLASSIC_SSSTORE_OPTS = [
		{ templateId: 105, huntingZoneId: 2800, _value: 111 },
		{ templateId: 1097, huntingZoneId: 84, _value: 111 },
		{ templateId: 1098, huntingZoneId: 84, _value: 111 },
		{ templateId: 1183, huntingZoneId: 72, _value: 111 },
		{ templateId: 2005, huntingZoneId: 183, _value: 111 },
		{ templateId: 2015, huntingZoneId: 58, _value: 111 },
		{ templateId: 2066, huntingZoneId: 183, _value: 111 },
		{ templateId: 2069, huntingZoneId: 183, _value: 111 },
		{ templateId: 30002, huntingZoneId: 63, _value: 111 },
		{ templateId: 30003, huntingZoneId: 63, _value: 111 }
	];
	const CLASSIC_NPC_EXTRAS = {
		store: CLASSIC_STORE_OPTS,
		sstore: CLASSIC_SSTORE_OPTS,
		ssstore: CLASSIC_SSSTORE_OPTS
	};
	const SHOP_DEFAULTS = {
		store: 70310,
		sstore: 250,
		ssstore: 111,
		vstore: 600,
		fstore: 16094,
		ffstore: 16095,
		fishstore: 1000,
		boxfstore: 1001,
		acraft: 193,
		scraft: 190,
		pcraft: 191,
		ecraft: 192,
		jcraft: 195,
		bel: 141,
		vng: 609,
		vgc: 6090,
		guard: 6112,
		bank: 1,
		gbank: 3,
		pbank: 9,
		cbank: 12
	};
	const SHOP_BY_VALUE = {
		70310: "store",
		16059: "store",
		16060: "store",
		16061: "store",
		16062: "store",
		16063: "store",
		16065: "store",
		16067: "store",
		16068: "store",
		16072: "store",
		16081: "store",
		16084: "store",
		16087: "store",
		16091: "store",
		16092: "store",
		58001: "store",
		59901: "store",
		2851665: "store",
		250: "sstore",
		58002: "sstore",
		111: "ssstore",
		600: "vstore",
		16094: "fstore",
		16096: "fstore",
		16095: "ffstore",
		1000: "fishstore",
		1001: "boxfstore",
		141: "bel",
		609: "vng",
		6090: "vgc",
		6112: "guard",
		193: "acraft",
		190: "scraft",
		191: "pcraft",
		192: "ecraft",
		195: "jcraft"
	};

	const gui = {
		parse(array, title, d = "") {
			for (let i = 0; i < array.length; i++) {
				if (d.length >= 20000) {
					d += "Gui data limit exceeded, some values may be missing.";
					break;
				}
				if (array[i].command) d += `<a href="admincommand:/@${array[i].command}">${array[i].text}</a>`;
				else if (!array[i].command) d += `${array[i].text}`;
				else continue;
			}
			mod.send("S_ANNOUNCE_UPDATE_NOTIFICATION", 1, {
				id: 0,
				title: title,
				body: d
			});
		}
	};


	const menu = require("./menu");
	const dungeonData = require("./dungeons");

	let bookmarks = new Map();
	let debug = false;
	let debugData = [];
	let premiumAvailable = false;
	let currentChannel = 0;
	let changeZoneEvent = null;
	// mod.game is shared by all mods and Toolbox doesn't clean it on unload,
	// so every listener added to it is kept here and removed in the destructor.
	let gearWarningEvent = null;
	const enterGameEvents = [];
	// The last move the client sent in this zone, and the spawn point (used until the first move).
	// Both are cleared on every loading screen, so a teleport never starts from another zone's spot.
	let locationEvent = null;
	let spawnLocation = null;
	const NO_POSITION = "No position yet: move a step first, then try again.";
	// "m journal" uses the location book the server put on the premium bar (S_PREMIUM_SLOT_DATALIST).
	const LOCATION_BOOK_IDS = [201023, 181117];
	let locationBookSlot = null;
	let isDrop = false;
	let curHp = 0;
	let maxHp = 0;
	let blockselectuser = false;
	let blockselectusertimer = null;
	let walkW = 0;
	let lasttimemoved = Date.now();
	let contract = null;
	let contractType = null;
	let opening = false;
	let gachaId = null;
	let gacha = false;
	let lastLocation = null;
	const liveQuestIds = new Set();
	const liveInstanceIds = new Set();
	const clientEvents = new Map();
	let eventListParsed = false;
	let serverEventIds = null;
	let serverListLevel = 0;
	let dangShownAt = 0;
	let storeTeleportMinLevel = 0;
	let storeTeleportBusy = false;
	const MAX_TELEPORT_TRIES = 8;

	if (mod.majorPatchVersion >= 94) {
		// enable padding
		[
			"C_REQUEST_REPUTATION_STORE_TELEPORT"
		].forEach(name =>
			mod.dispatch.addOpcode(name, mod.dispatch.connection.metadata.maps.protocol[name], true)
		);
	}

	mod.dispatch.addDefinition("C_REQUEST_CONTRACT", 50, [
		["name", "refString"],
		["data", "refBytes"],
		["type", "int32"],
		["target", "int64"],
		["value", "int32"],
		["name", "string"],
		["data", "bytes"]
	], true);

	mod.dispatch.addDefinition("C_REQUEST_REPUTATION_STORE_TELEPORT", 2, [
	], true);

	mod.dispatch.addDefinition("C_AVAILABLE_EVENT_MATCHING_LIST", 1, [
		["unk", "byte"]
	], true);

	mod.dispatch.addDefinition("S_VOTE_DISMISS_PARTY", 1, [
		["accept", "byte"]
	], true);

	mod.dispatch.addDefinition("C_VOTE_DISMISS_PARTY", 1, [
		["accept", "byte"]
	], true);

	mod.game.initialize(["party", "me.abnormalities", "inventory"]);

	// "m circle" used to save the turn rate as text, which made spin walk send NaN.
	mod.settings.circle = toTurnRate(mod.settings.circle, 1.57);

	const takenHotkeys = [];
	if (menu.pages !== undefined) {
		Object.values(menu.pages).forEach(page =>
			bindHotkeys(page, takenHotkeys)
		);
	}

	bindHotkeys(menu.categories, takenHotkeys);
	try {
		if (!registerHotkey(mod.settings.hotkey, () => show())) takenHotkeys.push(mod.settings.hotkey);
	} catch (e) {
		takenHotkeys.push(mod.settings.hotkey);
	}
	if (globalShortcut && takenHotkeys.length > 0) {
		mod.command.message(`These hotkeys are already used by another program or game window, so Proxy Menu did not set them: ${takenHotkeys.join(", ")}`);
	}

	addOpcodeAndDefinition(mod, "C_REQUEST_EVENT_MATCHING_TELEPORT", 0, [
		["unk1", "uint32"],
		["quest", "uint32"],
		["instance", "uint32"],
		["unk2", "uint32"],
		["unk3", "uint32"]
	]);

	function onEnterGame(fn) {
		enterGameEvents.push(fn);
		mod.game.on("enter_game", fn);
	}

	mod.game.me.on("change_zone", gearWarningEvent = () => {
		if (mod.game.me.inDungeon) {
			if (mod.game.inventory.findInEquipment(WhiskerIDs)) {
				mod.setTimeout(() => {
					mod.send("S_CHAT", 3, {
						channel: 21,
						authorName: "",
						message: Message
					});
				}, 10000);
			}
			if (mod.game.inventory.findInEquipment(NecklaceIDs)) {
				mod.setTimeout(() => {
					mod.send("S_CHAT", 3, {
						channel: 21,
						authorName: "",
						message: Message2
					});
				}, 15000);
			}
		}
	});

	mod.game.me.on("change_zone", changeZoneEvent = zone => {
		loadZone(zone);
	});

	mod.hook("C_CONFIRM_UPDATE_NOTIFICATION", 1, { order: 100010 }, () => false);

	mod.hook("C_ADMIN", 1, { order: 100010, filter: { fake: false, silenced: false, modified: null } }, event => {
		if (event.command.includes(";")) {
			event.command.split(";").forEach(cmd => {
				try {
					mod.command.exec(cmd);
				} catch (e) {
					return;
				}
			});
			return false;
		}
	});

	mod.hook("S_PLAYER_STAT_UPDATE", mod.majorPatchVersion === 92 ? 13 : 14, e => {
		curHp = e.hp;
		maxHp = e.maxHp;
	});

	mod.hook("S_CREATURE_CHANGE_HP", 6, e => {
		if (e.target !== mod.game.me.gameId) return;
		curHp = e.curHp;
		maxHp = e.maxHp;
	});

	mod.hook("C_PLAYER_LOCATION", 5, { filter: { fake: null } }, (event, fake) => {
		locationEvent = event;
		if (!fake) {
			if (!isDrop && (event.type === 2 || event.type === 10)) return false;
		}
	});

	mod.hook("S_SPAWN_ME", 3, event => {
		spawnLocation = { loc: event.loc, w: event.w };
	});

	mod.hook("C_REQUEST_EVENT_MATCHING_TELEPORT", 0, { filter: { fake: false } }, event => {
		rememberDungeonQuest(event.quest, event.instance);
		liveQuestIds.add(Number(event.quest));
		liveInstanceIds.add(Number(event.instance));
		if (debug) console.log("C_REQUEST_EVENT_MATCHING_TELEPORT:", event);
	});

	function dungeonBag() {
		if (!mod.settings.dungeonsByServer || typeof mod.settings.dungeonsByServer !== "object")
			mod.settings.dungeonsByServer = {};
		const server = currentServer();
		if (!server) return null;
		const bags = mod.settings.dungeonsByServer;
		if (!bags[server.key] || typeof bags[server.key] !== "object")
			bags[server.key] = { quests: [], instances: [] };
		return bags[server.key];
	}

	function saveServerDungeons() {
		const bag = dungeonBag();
		if (!bag) return;
		bag.quests = Array.from(liveQuestIds);
		bag.instances = Array.from(liveInstanceIds);
		try { if (typeof mod.saveSettings === "function") mod.saveSettings(); } catch (_) {}
	}

	function loadServerDungeons() {
		const bag = dungeonBag();
		if (!bag) return;
		liveQuestIds.clear();
		liveInstanceIds.clear();
		(bag.quests || []).forEach(id => {
			const n = Number(id);
			if (n > 0) liveQuestIds.add(n);
		});
		(bag.instances || []).forEach(id => {
			const n = Number(id);
			if (n > 0) liveInstanceIds.add(n);
		});
	}

	function ingestEventIds(ids, replace) {
		const next = (ids || []).map(Number).filter(n => Number.isFinite(n) && n > 0);
		if (!next.length) return;
		if (replace) liveQuestIds.clear();
		next.forEach(id => liveQuestIds.add(id));
		saveServerDungeons();
		if (debug) mod.command.message(`Vanguard list: ${liveQuestIds.size} events`);
	}

	function onEventMatchingList(event) {
		const rows = event.events || event.quests || [];
		eventListParsed = true;
		serverEventIds = rows.map(row => Number(row.id)).filter(id => id > 0);
		serverListLevel = Number(event.level) || myLevel();
		applyServerDungeons();
	}

	function myLevel() {
		try { return Number(mod.game && mod.game.me && mod.game.me.level) || 0; } catch (_) { return 0; }
	}

	// Every dungeon this server has put in any character's Vanguard list, with the lowest character
	// level that saw it (0 = unknown). The server gives each character only the dungeons for its level,
	// but its teleport has no character-level check (only item level), so dungeons at or below your
	// level stay usable after they leave your list.
	function seenDungeons() {
		const bag = dungeonBag();
		if (!bag) return {};
		if (!bag.seen || typeof bag.seen !== "object" || Array.isArray(bag.seen)) bag.seen = {};
		return bag.seen;
	}

	function rememberSeenDungeons(ids, level) {
		const seen = seenDungeons();
		const lv = Number(level) || 0;
		ids.forEach(id => {
			const key = String(id);
			const prev = Number(seen[key]) || 0;
			if (!(key in seen) || (lv > 0 && (prev === 0 || lv < prev))) seen[key] = lv;
		});
	}

	function dungeonIdsInBuffer(buf) {
		const found = [];
		if (!buf || buf.length < 8 || !clientEvents.size) return found;
		const seen = new Set();
		for (let i = 4; i + 4 <= buf.length; i += 4) {
			const value = buf.readInt32LE(i);
			if (!clientEvents.has(value) || seen.has(value)) continue;
			seen.add(value);
			found.push(value);
		}
		return found;
	}

	function applyServerDungeons() {
		if (!serverEventIds || !clientEvents.size) return;
		const ids = serverEventIds.filter(id => clientEvents.has(id));
		liveQuestIds.clear();
		ids.forEach(id => liveQuestIds.add(id));
		rememberSeenDungeons(ids, serverListLevel);
		saveServerDungeons();
		if (dangShownAt && Date.now() - dangShownAt < 2000) {
			dangShownAt = 0;
			show("dang", { silent: true });
		}
	}

	try {
		mod.hook("S_AVAILABLE_EVENT_MATCHING_LIST", "*", onEventMatchingList);
	} catch (_) {
		try { mod.hook("S_AVAILABLE_EVENT_MATCHING_LIST", 1, onEventMatchingList); } catch (__) {}
		try { mod.hook("S_AVAILABLE_EVENT_MATCHING_LIST", 2, onEventMatchingList); } catch (__) {}
	}
	try {
		mod.hook("S_AVAILABLE_EVENT_MATCHING_LIST", "raw", buf => {
			if (eventListParsed) return;
			const ids = dungeonIdsInBuffer(buf);
			if (!ids.length) return;
			serverEventIds = ids;
			serverListLevel = myLevel();
			applyServerDungeons();
		});
	} catch (_) {}

	try {
		mod.hook("S_DUNGEON_CLEAR_COUNT_LIST", 1, event => {
			const rows = (event && event.dungeons) || [];
			rows.forEach(row => {
				const id = Number(row.id);
				if (id > 0) liveInstanceIds.add(id);
			});
			saveServerDungeons();
		});
	} catch (_) {}

	if (mod.game && typeof mod.game.on === "function") {
		onEnterGame(() => {
			eventListParsed = false;
			serverEventIds = null;
			serverListLevel = 0;
			loadServerDungeons();
			loadClientDungeonEvents();
			mod.setTimeout(requestVanguardList, 1500);
		});
	}
	loadClientDungeonEvents();

	mod.hook("S_PREMIUM_SLOT_OFF", "raw", () => !mod.settings.premiumSlotEnabled);

	mod.hook("S_RETURN_TO_LOBBY", "raw", () => {
		premiumAvailable = false;
		locationBookSlot = null;
		locationEvent = null;
		spawnLocation = null;
		lastLocation = null;
	});

	mod.hook("S_LOAD_TOPO", "raw", () => {
		if (premiumAvailable || !mod.settings.premiumSlotEnabled || menu.premium.length === 0) return;
		mod.send("S_PREMIUM_SLOT_DATALIST", 2, {
			sets: [
				{ id: 0, inventory: [] }
			]
		});
	});

	// Runs before the hook below adds Proxy Menu's own buttons, so only the server's slots are seen.
	mod.hook("S_PREMIUM_SLOT_DATALIST", 2, event => {
		for (const set of event.sets) {
			const book = set.inventory.find(item => LOCATION_BOOK_IDS.includes(item.id));
			if (book) {
				locationBookSlot = { set: set.id, slot: book.slot, type: book.type, id: book.id };
				return;
			}
		}
	});

	mod.hook("S_PREMIUM_SLOT_DATALIST", 2, { order: Infinity, filter: { fake: null } }, event => {
		if (!mod.settings.premiumSlotEnabled || menu.premium.length === 0 || event.sets.length === 0) return;
		premiumAvailable = true;
		menu.premium.forEach(slot => {
			if (slot.class) {
				const classes = (Array.isArray(slot.class) ? slot.class : [slot.class]);
				if (!classes.includes(mod.game.me.class)) {
					return;
				}
			}
			if (slot.ifcmd && !mod.command.base.hooks.has(slot.ifcmd.toLocaleLowerCase())) {
				return;
			}
			if (slot.ifnocmd && mod.command.base.hooks.has(slot.ifnocmd.toLocaleLowerCase())) {
				return;
			}
			if (!mod.command.base.hooks.has(slot.command.split(" ")[0])) {
				return;
			}
			event.sets[0].inventory.push({
				slot: event.sets[0].inventory.length + 1,
				unk1: 1,
				type: 1,
				id: slot.id,
				amount: -1,
				cooldown: "30000",
				cooldownRemaining: "0",
				unk2: true
			});
		});
		return true;
	});

	mod.hook("C_USE_PREMIUM_SLOT", 1, event => {
		if (menu.premium.length === 0) return;
		let used = false;
		menu.premium.forEach(slot => {
			if (slot.command && event.id === slot.id) {
				mod.command.exec(slot.command);
				used = true;
			}
		});
		if (used) {
			return false;
		}
	});

	function toEntityId(id) {
		if (id == null || id === "") return null;
		if (typeof id === "bigint") return id === 0n ? null : id;
		if (typeof id === "string") {
			const s = id.startsWith("BIGINT:") ? id.slice(7) : id;
			if (!s || s === "0") return null;
			try {
				const n = BigInt(s);
				return n === 0n ? null : n;
			} catch (_) {
				return null;
			}
		}
		const n = Number(id);
		if (!Number.isFinite(n) || n === 0) return null;
		return n;
	}

	function currentServer() {
		let id = null;
		let name = "";
		try {
			if (mod.serverId != null && mod.serverId !== "") id = mod.serverId;
			else if (mod.game && mod.game.me && mod.game.me.serverId != null && mod.game.me.serverId !== "")
				id = mod.game.me.serverId;
		} catch (_) {}
		if (id == null || id === "") return null;
		try {
			const list = mod.serverList || (mod.connection && mod.connection.metadata && mod.connection.metadata.serverList);
			if (list && list[id] && list[id].name) name = String(list[id].name);
		} catch (_) {}
		const idStr = String(id);
		return { id: idStr, name, key: name ? `${idStr}-${name}` : idStr };
	}

	function currentServerId() {
		const server = currentServer();
		return server ? server.key : null;
	}

	function shopBag() {
		if (!mod.settings.shopByServer || typeof mod.settings.shopByServer !== "object")
			mod.settings.shopByServer = {};
		const server = currentServer();
		if (!server) return null;
		const bags = mod.settings.shopByServer;
		if (bags[server.key] && typeof bags[server.key] === "object") return bags[server.key];
		const legacy = bags[server.id];
		if (server.name && legacy && typeof legacy === "object" && !bags._legacyClaimed) {
			bags[server.key] = legacy;
			delete bags[server.id];
			bags._legacyClaimed = server.key;
			try { if (typeof mod.saveSettings === "function") mod.saveSettings(); } catch (_) {}
			return bags[server.key];
		}
		bags[server.key] = {};
		return bags[server.key];
	}

	function findSavedShop(name) {
		// NPC ids belong to one server and change when it restarts, so only this server's saved NPC
		// is used. Another server's id never opens a shop here.
		const current = shopBag();
		const mine = current && current[name];
		return mine && mine.gameId && mine.value ? mine : null;
	}

	function applyPersistedShops() {
		const key = currentServerId();
		if (key === lastServerKey) return;
		lastServerKey = key;
		const bag = shopBag();
		if (!bag) return;
		Object.entries(bag).forEach(([name, e]) => {
			if (!e || !mod.settings.npc[name]) return;
			const id = toEntityId(e.gameId);
			const v = Number(e.value);
			if (id == null || !Number.isFinite(v) || v <= 0) return;
			mod.settings.npc[name].gameId = id;
			mod.settings.npc[name].value = v;
		});
		["store", "sstore"].forEach(name => {
			if (!mod.settings.npc[name]) return;
			if (bag[name] && bag[name].gameId && bag[name].value) return;
			mod.settings.npc[name].gameId = null;
		});
	}

	function noteLive(name, target, value) {
		if (!name || !mod.settings.npc[name]) return;
		const id = toEntityId(target);
		const v = Number(value);
		if (id == null || !Number.isFinite(v) || v <= 0) return;
		liveNpc.set(name, { gameId: id, value: v });
	}

	function sameShopEntry(saved, entry) {
		if (!saved || typeof saved !== "object") return false;
		const keys = Object.keys(entry);
		return Object.keys(saved).length === keys.length && keys.every(key => String(saved[key]) === String(entry[key]));
	}

	function persistHubShop(name, target, value, zone) {
		noteLive(name, target, value);
		const id = toEntityId(target);
		const v = Number(value);
		if (id == null || !Number.isFinite(v) || v <= 0) return;
		const isHub = REMOTE_HUB_ZONES.has(Number(zone));
		const bag = shopBag();
		// The same NPCs spawn again every time they come into view: only write config.json when something changed.
		if (!isHub && bag && bag[name] && bag[name].hub) {
			const city = { gameId: String(id), value: v, zone: Number(zone) || 0 };
			const cityChanged = !sameShopEntry(bag[`${name}City`], city);
			bag[`${name}City`] = city;
			rememberSeenShop(name, id, v, false);
			if (cityChanged) {
				try { if (typeof mod.saveSettings === "function") mod.saveSettings(); } catch (_) {}
			}
			return;
		}
		const entry = { gameId: String(id), value: v, hub: !!isHub };
		const changed = String(toEntityId(mod.settings.npc[name].gameId)) !== String(id) ||
			Number(mod.settings.npc[name].value) !== v ||
			(bag && !sameShopEntry(bag[name], entry));
		mod.settings.npc[name].gameId = id;
		mod.settings.npc[name].value = v;
		if (bag) bag[name] = entry;
		rememberSeenShop(name, id, v, isHub);
		if (changed) {
			try { if (typeof mod.saveSettings === "function") mod.saveSettings(); } catch (_) {}
		}
	}

	function shopNameForValue(value) {
		const v = Number(value);
		if (!Number.isFinite(v) || v <= 0) return null;
		if (SHOP_BY_VALUE[v]) return SHOP_BY_VALUE[v];
		if (v >= 16000 && v <= 17000) return "store";
		return null;
	}

	function storeCatalogForZone(zone) {
		const z = Number(zone);
		if (!Number.isFinite(z) || z <= 0) return SHOP_DEFAULTS.store;
		if (REMOTE_HUB_ZONES.has(z)) return 70310;
		const opts = npcOpts("store");
		const hit = opts.find(o => o.huntingZoneId === z);
		if (hit) return hit._value;
		return SHOP_DEFAULTS.store;
	}

	function catalogValue(name, zone) {
		if (name === "store") return storeCatalogForZone(zone);
		const z = Number(zone);
		const opts = npcOpts(name);
		const hit = opts.find(o => o.huntingZoneId === z);
		if (hit) return hit._value;
		return SHOP_DEFAULTS[name];
	}

	function npcOpts(name) {
		const npc = mod.settings.npc[name];
		const opts = (npc && Array.isArray(npc.opts)) ? npc.opts.slice() : [];
		const extras = CLASSIC_NPC_EXTRAS[name];
		if (extras) {
			extras.forEach(extra => {
				if (!opts.some(o => o.templateId === extra.templateId && o.huntingZoneId === extra.huntingZoneId))
					opts.push(extra);
			});
		}
		if (name === "store")
			return opts.filter(o => !(o.templateId === 1101 && o.huntingZoneId === 63));
		return opts;
	}

	function learnShopOpt(name, templateId, huntingZoneId, value) {
		if (name !== "store" && name !== "sstore") return;
		const tpl = Number(templateId);
		const hz = Number(huntingZoneId);
		const v = Number(value);
		if (!Number.isFinite(tpl) || tpl <= 0 || !Number.isFinite(hz) || hz <= 0 || !Number.isFinite(v) || v <= 0) return;
		if (shopNameForValue(v) !== name) return;
		const npc = mod.settings.npc[name];
		if (!npc) return;
		if (!Array.isArray(npc.opts)) npc.opts = [];
		if (npc.opts.some(o => o.templateId === tpl && o.huntingZoneId === hz)) return;
		const knownTemplate = npc.opts.some(o => o.templateId === tpl)
			|| (CLASSIC_NPC_EXTRAS[name] || []).some(o => o.templateId === tpl);
		if (!knownTemplate) return;
		npc.opts.push({ templateId: tpl, huntingZoneId: hz, _value: v });
	}

	function currentZoneId() {
		try {
			if (mod.game && mod.game.me && mod.game.me.zone != null) return Number(mod.game.me.zone);
		} catch (_) {}
		return 0;
	}

	function lastDialogInThisZone() {
		if (!lastDialog) return false;
		const z = currentZoneId();
		const d = Number(lastDialog.zone);
		if (!z || !d) return true;
		return z === d;
	}

	function shopButtonFromDialog() {
		if (!lastDialog) return null;
		if (lastDialog.shops && lastDialog.shops.store) return lastDialog.shops.store;
		const entries = lastDialog.entries || [];
		for (let i = 0; i < entries.length; i++) {
			if (shopNameForValue(entries[i].type) === "store" || DIALOG_SHOP_BUTTON[entries[i].type] === "store")
				return { index: entries[i].index, value: entries[i].type };
		}
		return null;
	}

	function spawnLoc(event) {
		if (event && event.loc) return event.loc;
		if (event && event.x != null) return { x: event.x, y: event.y, z: event.z };
		return null;
	}

	function playerLoc() {
		try {
			if (mod.game && mod.game.me && mod.game.me.loc) return mod.game.me.loc;
		} catch (_) {}
		if (locationEvent && locationEvent.loc) return locationEvent.loc;
		return null;
	}

	function distSq(a, b) {
		if (!a || !b || a.x == null || b.x == null) return Infinity;
		const dx = a.x - b.x;
		const dy = a.y - b.y;
		return dx * dx + dy * dy;
	}

	function rememberSpawn(event) {
		const gameId = toEntityId(event.gameId);
		if (gameId == null) return;
		const row = {
			gameId,
			templateId: Number(event.templateId),
			huntingZoneId: Number(event.huntingZoneId),
			loc: spawnLoc(event)
		};
		const i = spawnedNpcs.findIndex(s => String(s.gameId) === String(gameId));
		if (i >= 0) spawnedNpcs[i] = row;
		else spawnedNpcs.push(row);
	}

	// A shop that lists its own NPCs for a zone must only match those NPCs there.
	// Matching by template alone picked unrelated Highwatch NPCs that share a template number
	// with another zone's merchant, so the first tries were refused.
	function zoneHasOpts(opts, huntingZoneId) {
		const hz = Number(huntingZoneId);
		return opts.some(o => o.huntingZoneId === hz);
	}

	function knownShopNpc(name, templateId, huntingZoneId) {
		const tpl = Number(templateId);
		const hz = Number(huntingZoneId);
		if (!Number.isFinite(tpl)) return false;
		const opts = npcOpts(name);
		if (opts.some(o => o.templateId === tpl && o.huntingZoneId === hz)) return true;
		if (REMOTE_HUB_ZONES.has(hz) && !zoneHasOpts(opts, hz) && opts.some(o => o.templateId === tpl)) return true;
		if (name === "store" && (tpl === 1103 || tpl === 1124)) return true;
		if (name === "store" && tpl === 1001 && (hz === 63 || currentZoneId() === 63)) return true;
		return false;
	}

	function dialogNpcStillSpawned() {
		if (!lastDialog) return false;
		const id = toEntityId(lastDialog.gameId);
		if (id == null) return false;
		return spawnedNpcs.some(s => String(s.gameId) === String(id));
	}

	function matchSpawnedShop(name, s) {
		const opts = npcOpts(name);
		const exact = opts.find(o => o.templateId === s.templateId && o.huntingZoneId === s.huntingZoneId);
		if (exact) return exact._value;
		const here = currentZoneId();
		if ((REMOTE_HUB_ZONES.has(here) || REMOTE_HUB_ZONES.has(s.huntingZoneId)) && !zoneHasOpts(opts, s.huntingZoneId)) {
			const byTpl = opts.find(o => o.templateId === s.templateId);
			if (byTpl) return byTpl._value;
		}
		if (name === "store" && (s.templateId === 1103 || s.templateId === 1124))
			return catalogValue("store", here || s.huntingZoneId);
		if (name === "store" && s.templateId === 1001 && (s.huntingZoneId === 63 || here === 63))
			return 16063;
		return null;
	}

	function bestSpawnedShop(name, nearbyOnly) {
		const here = playerLoc();
		const range = NPC_USE_RANGE * NPC_USE_RANGE;
		let best = null;
		let bestD = Infinity;
		for (let i = 0; i < spawnedNpcs.length; i++) {
			const s = spawnedNpcs[i];
			const value = matchSpawnedShop(name, s);
			if (value == null) continue;
			const d = (!here || !s.loc) ? 0 : distSq(here, s.loc);
			if (nearbyOnly && d > range) continue;
			if (d <= bestD) {
				bestD = d;
				best = { gameId: s.gameId, value, nearby: d <= range };
			}
		}
		return best;
	}

	function contactNpc(gameId, name) {
		const id = toEntityId(gameId);
		if (id == null) return false;
		clearPendingShop();
		pendingShop = name;
		try {
			mod.send("C_NPC_CONTACT", 2, { gameId: id });
			pendingShopTimer = mod.setTimeout(() => {
				if (pendingShop !== name) return;
				clearPendingShop();
				sendShopContract(name);
			}, 800);
			return true;
		} catch (_) {
			clearPendingShop();
			return false;
		}
	}

	function dialogEntries(event) {
		const out = [];
		const options = event.options || [];
		for (let i = 0; i < options.length; i++) {
			const o = options[i];
			if (!o) continue;
			out.push({ index: o.index != null ? o.index : i, type: o.type });
		}
		const buttons = event.buttons || [];
		for (let i = 0; i < buttons.length; i++) {
			const b = buttons[i];
			if (!b) continue;
			const index = b.index != null ? b.index : (b.id != null ? b.id : i);
			out.push({ index, type: b.type });
		}
		return out;
	}

	function clearPendingShop() {
		pendingShop = null;
		if (pendingShopTimer) {
			try { mod.clearTimeout(pendingShopTimer); } catch (_) {}
			pendingShopTimer = null;
		}
	}

	function clickDialogShop(name) {
		if (!lastDialog || lastDialog.id == null || !lastDialog.open) return false;
		const shop = lastDialog.shops && lastDialog.shops[name];
		if (!shop) return false;
		try {
			mod.send("C_DIALOG", 1, {
				id: lastDialog.id,
				index: shop.index,
				questReward: -1,
				unk: -1
			});
			return true;
		} catch (_) {
			return false;
		}
	}

	function rememberSeenShop(name, id, value, hub) {
		if (name !== "store" && name !== "sstore") return;
		const target = toEntityId(id);
		const v = Number(value);
		if (target == null || !Number.isFinite(v) || v <= 0) return;
		const list = seenShops[name];
		const key = String(target);
		const i = list.findIndex(e => String(e.target) === key);
		if (i >= 0) list.splice(i, 1);
		if (hub) list.unshift({ target, value: v });
		else list.push({ target, value: v });
		if (list.length > 6) list.pop();
	}

	function pushShopCandidate(out, id, value) {
		const target = toEntityId(id);
		const v = Number(value);
		if (target == null || !Number.isFinite(v) || v <= 0) return;
		if (out.some(c => String(c.target) === String(target))) return;
		out.push({ target, value: v });
	}

	function shopCandidates(name) {
		const out = [];
		const npc = mod.settings.npc[name];
		const worked = workingShop.get(name);
		if (worked) pushShopCandidate(out, worked.target, worked.value);
		for (let i = 0; i < spawnedNpcs.length; i++) {
			const s = spawnedNpcs[i];
			if (!REMOTE_HUB_ZONES.has(s.huntingZoneId)) continue;
			const value = matchSpawnedShop(name, s);
			if (value != null) pushShopCandidate(out, s.gameId, value);
		}
		const saved = (shopBag() || {})[name];
		const seen = seenShops[name] || [];
		const savedId = saved && toEntityId(saved.gameId);
		const savedIsLive = savedId != null && (
			spawnedNpcs.some(s => String(s.gameId) === String(savedId))
			|| seen.some(s => String(s.target) === String(savedId))
		);
		if (saved && savedIsLive)
			pushShopCandidate(out, saved.gameId, saved.value || (npc && npc.value) || SHOP_DEFAULTS[name]);
		const spawned = bestSpawnedShop(name, false);
		if (spawned) pushShopCandidate(out, spawned.gameId, spawned.value);
		if (saved)
			pushShopCandidate(out, saved.gameId, saved.value || (npc && npc.value) || SHOP_DEFAULTS[name]);
		if (npc) pushShopCandidate(out, npc.gameId, npc.value || SHOP_DEFAULTS[name]);
		for (let i = 0; i < seen.length; i++) pushShopCandidate(out, seen[i].target, seen[i].value);
		return out;
	}

	function dispatchShopContract(name, target, value) {
		const npc = mod.settings.npc[name];
		if (!npc) return;
		const buffer = Buffer.alloc(4);
		buffer.writeUInt32LE((Number(value) || 0) >>> 0);
		mod.send("C_REQUEST_CONTRACT", 50, {
			type: npc.type,
			target: target || 0,
			value: Number(value) || 0,
			name: "",
			data: buffer
		});
	}

	// Watch one shop click: `expected` requests will be sent (one per candidate NPC), `hadNpc` says
	// whether any of them named an NPC. If every one is refused, say so in chat.
	function startShopCheck(name, expected, hadNpc) {
		clearShopCheck();
		const npc = mod.settings.npc[name];
		if (!npc || !NPC_BOUND_SHOP_TYPES.has(Number(npc.type))) return;
		shopCheck = { name, type: Number(npc.type), expected: Math.max(1, expected), hadNpc: !!hadNpc, replies: 0, timer: null };
	}

	function clearShopCheck() {
		if (shopCheck && shopCheck.timer) {
			try { mod.clearTimeout(shopCheck.timer); } catch (_) {}
		}
		shopCheck = null;
	}

	function onShopReply(e) {
		const check = shopCheck;
		if (!check || Number(e.type) !== check.type) return;
		check.replies++;
		if (check.timer) {
			try { mod.clearTimeout(check.timer); } catch (_) {}
		}
		// S_REQUEST_CONTRACT (the shop opening) clears the check before this runs.
		check.timer = mod.setTimeout(() => {
			check.timer = null;
			if (shopCheck !== check || check.replies < check.expected) return;
			shopCheck = null;
			warnShopRefused(check.name, check.hadNpc);
		}, SHOP_REPLY_WAIT_MS);
	}

	function shopPlace(name) {
		const saved = (shopBag() || {})[name];
		if (saved && saved.hub) return "Highwatch";
		const zones = npcOpts(name).map(o => Number(o.huntingZoneId));
		if (zones.some(z => REMOTE_HUB_ZONES.has(z))) return "Highwatch";
		if (zones.includes(63)) return "Velika";
		return null;
	}

	function warnShopRefused(name, hadNpc) {
		const now = Date.now();
		if (now - (shopWarnedAt.get(name) || 0) < SHOP_WARN_GAP_MS) return;
		shopWarnedAt.set(name, now);
		const label = SHOP_LABELS[name] || name;
		const place = shopPlace(name);
		const go = place ? `Go to ${place} once` : "Go near one of its NPCs once";
		mod.command.message(hadNpc
			? `${label} didn't open: the NPC saved for it is out of date (NPC ids change when the server restarts). ${go}; Proxy Menu saves the new NPC as soon as it comes into view.`
			: `${label} didn't open: no NPC for this shop has been seen on this server yet. ${go}; Proxy Menu saves it as soon as it comes into view.`);
	}

	function openChainedShop(name) {
		applyPersistedShops();
		const token = ++shopChain;
		const candidates = shopCandidates(name);
		startShopCheck(name, candidates.length, candidates.length > 0);
		const step = (index) => {
			if (token !== shopChain) return;
			if (index >= candidates.length) {
				if (index === 0) dispatchShopContract(name, 0, SHOP_DEFAULTS[name] || 0);
				return;
			}
			const c = candidates[index];
			lastShopSend = { name, target: c.target, value: c.value, token };
			dispatchShopContract(name, c.target, c.value);
			if (index + 1 < candidates.length)
				mod.setTimeout(() => step(index + 1), 650);
		};
		step(0);
	}

	function sendShopContract(name) {
		const npc = mod.settings.npc[name];
		if (!npc) return;
		if (name === "store" || name === "sstore") {
			openChainedShop(name);
			return;
		}
		let target = 0;
		let value = Number(SHOP_DEFAULTS[name] || npc.value) || 0;
		if (NPC_BOUND_SHOP_TYPES.has(Number(npc.type))) {
			applyPersistedShops();
			// Only this server's saved NPC: npc.gameId can still hold another server's NPC id.
			const saved = findSavedShop(name);
			const savedId = toEntityId(saved && saved.gameId);
			if (savedId) {
				target = savedId;
				value = Number(saved.value || SHOP_DEFAULTS[name] || npc.value) || 0;
			} else {
				const spawned = bestSpawnedShop(name, false);
				if (spawned) {
					target = toEntityId(spawned.gameId) || 0;
					value = Number(spawned.value || value) || 0;
					persistHubShop(name, spawned.gameId, spawned.value, currentZoneId());
				}
			}
		}
		startShopCheck(name, 1, !!target);
		dispatchShopContract(name, target, value);
	}

	applyPersistedShops();
	try {
		onEnterGame(() => {
			lastServerKey = null;
			workingShop.clear();
			seenShops.store.length = 0;
			seenShops.sstore.length = 0;
			clearShopCheck();
			shopChain++;
			applyPersistedShops();
		});
	} catch (_) {}

	function onSpawnNpc(event) {
		applyPersistedShops();
		rememberSpawn(event);
		Object.entries(mod.settings.npc).forEach(([name, npc]) => {
			if (!npc) return;
			const opts = npcOpts(name);
			let opt = opts.find(option => option.templateId === event.templateId && option.huntingZoneId === event.huntingZoneId);
			if (!opt && REMOTE_HUB_ZONES.has(Number(event.huntingZoneId)) && !zoneHasOpts(opts, event.huntingZoneId)) {
				opt = opts.find(option => option.templateId === event.templateId);
			}
			if (!opt && name === "store" && (event.templateId === 1103 || event.templateId === 1124))
				opt = { _value: 16063 };
			if (!opt && name === "store" && event.templateId === 1001 &&
				(Number(event.huntingZoneId) === 63 || currentZoneId() === 63))
				opt = { _value: 16063 };
			if (opt) persistHubShop(name, event.gameId, opt._value, event.huntingZoneId);
			else forgetWrongHubShop(name, event.gameId, opts, event.huntingZoneId);
		});
	}

	// Older versions could save a Highwatch NPC that only shares a template number with this shop's
	// NPC elsewhere (fstore was saved as the weaponsmith). When that NPC is seen again, drop it.
	function forgetWrongHubShop(name, gameId, opts, huntingZoneId) {
		if (!REMOTE_HUB_ZONES.has(Number(huntingZoneId)) || !zoneHasOpts(opts, huntingZoneId)) return;
		const id = toEntityId(gameId);
		const bag = shopBag();
		const saved = bag && bag[name];
		if (id == null || !saved || String(toEntityId(saved.gameId)) !== String(id)) return;
		delete bag[name];
		if (String(toEntityId(mod.settings.npc[name].gameId)) === String(id)) mod.settings.npc[name].gameId = null;
		liveNpc.delete(name);
		workingShop.delete(name);
		try { if (typeof mod.saveSettings === "function") mod.saveSettings(); } catch (_) {}
	}
	try {
		mod.hook("S_SPAWN_NPC", "*", onSpawnNpc);
	} catch (_) {
		mod.hook("S_SPAWN_NPC", mod.majorPatchVersion >= 101 ? 12 : 11, onSpawnNpc);
	}
	try {
		mod.hook("S_DESPAWN_NPC", "*", e => {
			const id = toEntityId(e.gameId);
			if (id == null) return;
			const i = spawnedNpcs.findIndex(s => String(s.gameId) === String(id));
			if (i >= 0) spawnedNpcs.splice(i, 1);
		});
	} catch (_) {}

	mod.hook("S_LOAD_TOPO", "raw", () => {
		locationEvent = null;
		spawnLocation = null;
		lastLocation = null;
		liveNpc.clear();
		spawnedNpcs.length = 0;
		lastDialog = null;
		clearPendingShop();
		clearShopCheck();
		shopChain++;
	});

	function hookDialog(event) {
		const entries = dialogEntries(event);
		const first = entries[0];
		if (debug) {
			debugData = [
				"Detected NPC:",
				`   "value": ${first && first.type}`,
				`   "gameId": ${event.gameId}`,
				`   "templateId": ${event.questId != null ? event.questId : event.templateId}`,
				`   "huntingZoneId": ${event.huntingZoneId}`
			];
		}
		const shops = {};
		const tpl = event.questId != null ? event.questId : event.templateId;
		for (let i = 0; i < entries.length; i++) {
			const name = shopNameForValue(entries[i].type);
			if (!name) continue;
			learnShopOpt(name, tpl, event.huntingZoneId, entries[i].type);
			if (knownShopNpc(name, tpl, event.huntingZoneId))
				persistHubShop(name, event.gameId, entries[i].type, event.huntingZoneId);
			else
				noteLive(name, event.gameId, entries[i].type);
			shops[name] = { index: entries[i].index, value: entries[i].type };
		}
		for (let i = 0; i < entries.length; i++) {
			const name = DIALOG_SHOP_BUTTON[entries[i].type];
			if (!name || shops[name] || !mod.settings.npc[name]) continue;
			const value = catalogValue(name, event.huntingZoneId || currentZoneId());
			if (knownShopNpc(name, tpl, event.huntingZoneId))
				persistHubShop(name, event.gameId, value, event.huntingZoneId);
			else
				noteLive(name, event.gameId, value);
			shops[name] = { index: entries[i].index, value };
		}
		lastDialog = {
			id: event.id,
			gameId: event.gameId,
			zone: event.huntingZoneId,
			shops,
			entries,
			open: true
		};
		if (pendingShop) {
			const name = pendingShop;
			if (clickDialogShop(name)) {
				clearPendingShop();
			} else {
				clearPendingShop();
				sendShopContract(name);
			}
		}
	}
	try {
		mod.hook("S_DIALOG", "*", hookDialog);
	} catch (_) {
		try { mod.hook("S_DIALOG", 3, hookDialog); } catch (__) {}
		mod.hook("S_DIALOG", 2, hookDialog);
	}
	try {
		mod.hook("S_DIALOG_CLOSE", "*", () => {
			if (lastDialog) lastDialog.open = false;
		});
	} catch (_) {}

	mod.hook("C_PLAYER_LOCATION", 5, event => {
		if ([0, 1, 5, 6].indexOf(event.type) > -1)
			lasttimemoved = Date.now();
	});

	// Flying counts as moving (type 0 = hovering in place does not).
	try {
		mod.hook("C_PLAYER_FLYING_LOCATION", 4, event => {
			if (event.type !== 0)
				lasttimemoved = Date.now();
		});
	} catch (_) {}

	// A new character starts with a fresh idle timer.
	let lobbyBlockedAt = 0;
	onEnterGame(() => {
		lasttimemoved = Date.now();
		lobbyBlockedAt = 0;
	});

	// Blocks the game's own return to character select after 1 hour without moving (the client's AFK logout).
	// A second "Change character" click 1-30 s after a blocked one goes through, so you can still switch.
	// Same rule as AFKer, collect-event-rewards and Rootbeer: the hook also sees clicks another mod already
	// blocked (silenced: null), so one second click is enough for all of them, and only the first mod that
	// blocks prints a message.
	mod.hook("C_RETURN_TO_LOBBY", "raw", { filter: { silenced: null } }, (code, data) => {
		const now = Date.now();
		const last = lobbyBlockedAt;
		if (data.$silenced) {
			lobbyBlockedAt = now;
			return;
		}
		if (now - lasttimemoved < 3600000) return;
		if (last && now - last >= 1000 && now - last <= 30000) {
			lobbyBlockedAt = 0;
			return;
		}
		lobbyBlockedAt = now;
		if (!last || now - last > 30000)
			mod.command.message("Proxy Menu blocked the return to character select (no movement for 1 hour). Move, or click it again within 30 seconds to go.");
		return false;
	});

	const commands = {
		$none: () => show(),
		tohw: () => vanguardStoreTeleport(),
		premium: () => {
			mod.settings.premiumSlotEnabled = !mod.settings.premiumSlotEnabled;
			mod.command.message(`Extra premium-bar menu icons: ${mod.settings.premiumSlotEnabled ? "enabled" : "disabled"}`);
		},
		lobby: () => {
			mod.send("C_RETURN_TO_LOBBY", 1);
		},
		drop: () => {
			mod.send("C_LEAVE_PARTY", 1);
		},
		disband: () => {
			mod.send("C_DISMISS_PARTY", 1);
		},
		reset: () => {
			mod.send("C_RESET_ALL_DUNGEON", 1);
		},
		exit: () => {
			mod.send("S_EXIT", 3, { category: 0, code: 0 });
		},
		journal: () => {
			if (!locationBookSlot) {
				mod.command.message("No location book on your premium bar.");
				return;
			}
			mod.send("C_USE_PREMIUM_SLOT", 1, locationBookSlot);
		},
		build: () => {
			mod.settings.spawnBuild = !mod.settings.spawnBuild;
			mod.command.message(`Signs, trees, calendar: ${mod.settings.spawnBuild ? "hidden" : "visible"}`);
		},
		scene: () => {
			mod.settings.blockscene = !mod.settings.blockscene;
			mod.command.message(`Skip cutscenes: ${mod.settings.blockscene ? "enabled" : "disabled"}`);
		},
		fix: () => {
			mod.settings.fix = !mod.settings.fix;
			mod.command.message(`JustSpam F: ${mod.settings.fix ? "enabled" : "disabled"}`);
		},
		tolobby: () => {
			mod.settings.lobby = !mod.settings.lobby;
			mod.command.message(`Fast character select: ${mod.settings.lobby ? "enabled" : "disabled"}`);
		},
		drunk: () => {
			mod.settings.drunk = !mod.settings.drunk;
			mod.command.message(`Hide drunk screen: ${mod.settings.drunk ? "on" : "off"}`);
		},
		brooch: () => {
			mod.settings.brooch = !mod.settings.brooch;
			mod.command.message(`Hide brooch animation: ${mod.settings.brooch ? "on" : "off"}`);
		},
		dbe: () => {
			mod.settings.backstep = !mod.settings.backstep;
			mod.command.message(`Auto reset evade (Priest): ${mod.settings.backstep ? "enabled" : "disabled"}`);
		},
		ggreset: () => {
			mod.settings.ggreset = !mod.settings.ggreset;
			mod.command.message(`Auto reset Velik's Sanctuary after teleport scroll: ${mod.settings.ggreset ? "enabled" : "disabled"}`);
		},
		autoaccept: () => {
			mod.settings.autoaccept = !mod.settings.autoaccept;
			mod.command.message(`Auto accept party: ${mod.settings.autoaccept ? "enabled" : "disabled"}`);
		},
		autoreset: () => {
			mod.settings.autoreset = !mod.settings.autoreset;
			mod.command.message(`Auto accept dungeon reset / party disband: ${mod.settings.autoreset ? "enabled" : "disabled"}`);
		},
		hotkey: arg => {
			if (!arg) {
				mod.command.message(`Current hotkey: ${mod.settings.hotkey}`);
			} else {
				if (!globalShortcut) {
					return mod.command.message("Hotkeys only work in the Toolbox window version.");
				}
				if (arg.toLowerCase() !== mod.settings.hotkey.toLowerCase() || !keybinds.has(mod.settings.hotkey)) {
					let hotkey = arg;
					try {
						hotkey = arg.toLowerCase().split("+").map(w => w[0].toUpperCase() + w.substr(1)).join("+");
						if ([...keybinds].some(keybind => keybind.toLowerCase() === hotkey.toLowerCase())) {
							return mod.command.message(`Hotkey ${hotkey} is already a Proxy Menu hotkey. Current hotkey: ${mod.settings.hotkey}`);
						}
						if (!registerHotkey(hotkey, () => show())) {
							return mod.command.message(`Hotkey ${hotkey} is already used by another program or game window. Current hotkey: ${mod.settings.hotkey}`);
						}
					} catch (e) {
						return mod.command.message(`Invalid hotkey: ${hotkey}`);
					}
					if (keybinds.has(mod.settings.hotkey) && mod.settings.hotkey !== hotkey) {
						globalShortcut.unregister(mod.settings.hotkey);
						keybinds.delete(mod.settings.hotkey);
					}
					mod.settings.hotkey = hotkey;
				}
				mod.command.message(`New hotkey: ${mod.settings.hotkey}`);
			}
		},
		use: id => useItem(id),
		et: (quest, instance) => eventTeleport(quest, instance),
		debug: () => {
			debug = !debug;
			mod.command.message(`Debug mode ${debug ? "enabled" : "disabled"}.`);
		},
		$default: arg => {
			if (arg[0] === "$") {
				show(arg.slice(1));
			}
		},
		cha: (meow) => {
			if (!isNaN(meow)) changeChannel(meow);
			else if (["n"].includes(meow)) changeChannel(currentChannel.channel + 1);
			else if (["b"].includes(meow)) changeChannel(currentChannel.channel - 1);
			else console.log("Invalid value");
		},
		broker: () => {
			mod.send("S_NPC_MENU_SELECT", 1, { type: 28 });
		},
		sla: percent => {
			if (!percent || isDrop) return;
			if (!locationEvent) return mod.command.message(NO_POSITION);
			percent = (parseInt(curHp) * 100 / parseInt(maxHp)) - Number(percent);
			if (percent <= 0) {
				return mod.command.message("Not enough HP");
			}
			dropHp(percent);
		},
		backwalk: () => {
			mod.settings.backwalk = !mod.settings.backwalk;
			mod.command.message(`Walk backward (others see it): ${mod.settings.backwalk ? "enabled" : "disabled"}`);
		},
		circlewalk: () => {
			mod.settings.circlewalk = !mod.settings.circlewalk;
			mod.command.message(`Spin walk (others see it): ${mod.settings.circlewalk ? "enabled" : "disabled"}`);
		},
		circle: arg => {
			const rate = toTurnRate(arg, null);
			if (rate === null) {
				return mod.command.message(`Turn rate must be a number, for example 1.57. Now: ${mod.settings.circle}`);
			}
			mod.settings.circle = rate;
			mod.command.message(`Turn rate <font color="#5da8ce">${rate}</font>`);
		},
		autobox: () => {
			mod.settings.openbox = !mod.settings.openbox;
			mod.command.message(`One-click box open: ${mod.settings.openbox ? "enabled" : "disabled"}`);
		},
		boxdelay: (arg) => {
			if (arg === "0") {
				mod.settings.boxdelay = 0;
				mod.command.message("Box open delay removed");
			} else if (!isNaN(arg)) {
				mod.settings.boxdelay = parseInt(arg);
				mod.command.message(`Open delay: ${ mod.settings.boxdelay / 1000 } sec`);
			}
		},
		aero: (arg) => {
			if (mod.settings.aeromanual) {
				if (weather[arg]) {
					if (mod.settings.aero === arg) {
						mod.settings.aeromanual = false;
						mod.settings.aero = "normal";
						mod.command.message("Weather disabled.");
					} else {
						mod.settings.aero = arg;
						mod.command.message(`Weather changed to: ${arg}`);
					}
					meteo();
				} else {
					mod.command.message("Invalid weather. Options: normal, snow, dark, night.");
				}
			} else if (weather[arg]) {
				mod.settings.aeromanual = true;
				mod.settings.aero = arg;
				mod.command.message(`Weather enabled: ${arg}`);
				meteo();
			} else {
				mod.command.message("Invalid weather. Options: normal, snow, dark, night.");
			}
		}
	};

	function openRemoteNpc(name) {
		sendShopContract(name);
	}

	Object.keys(mod.settings.npc).forEach(name => {
		commands[name] = () => openRemoteNpc(name);
	});

	mod.command.add(COMMAND, commands);

	mod.command.add("clear", () => {
		mod.command.message("\n".repeat(75));
	});

	mod.command.add("just", {
		loc: () => {
			const pos = needPosition();
			if (!pos) return;
			mod.command.message(
				`Zone: ${mod.game.me.zone} ` +
				`x: ${Math.round(pos.loc.x)} ` +
				`y: ${Math.round(pos.loc.y)} ` +
				`z: ${Math.round(pos.loc.z)} ` +
				`w: ${pos.w.toFixed(2)}`
			);
			console.log(
				`loc: ${pos.loc.x}, ${pos.loc.y}, ${pos.loc.z}`, "|",
				`w: ${pos.w} (${180 * pos.w / Math.PI})`);
		},
		to: name => {
			loadZone(mod.game.me.zone);

			if (name) {
				if (!bookmarks.has(name)) {
					return mod.command.message(`Cannot found bookmark: ${name}, zone: ${mod.game.me.zone}`);
				}
				const loc = bookmarks.get(name);
				teleportInstant(loc.x, loc.y, loc.z, loc.w, mod.game.me.zone);
			} else {
				teleportList();
			}
		},
		save: (name, zOffset = 0) => {
			const pos = needPosition();
			if (!pos) return;
			const z = zOffset ? pos.loc.z + Number(zOffset) : pos.loc.z;
			if (name) {
				bookmarks.set(name, {
					x: pos.loc.x,
					y: pos.loc.y,
					z: z,
					w: pos.w
				});
				saveBookmarks();
			}
			mod.command.message(
				`Location is saved: ${name}. Zone: ${mod.game.me.zone}, ` +
				`x: ${Math.round(pos.loc.x)}, ` +
				`y: ${Math.round(pos.loc.y)}, ` +
				`z: ${Math.round(z)}, w: ${pos.w.toFixed(2)}]`
			);
		},
		remove: name => {
			if (name) {
				if (!bookmarks.has(name)) {
					mod.command.message(`Cannot found bookmark: ${name}, zone: ${mod.game.me.zone}`);
				} else {
					bookmarks.delete(name);
					mod.command.message(`Bookmark has removed: ${name}, zone: ${mod.game.me.zone}`);
					saveBookmarks();
				}
			}
		},
		guiremove: (name, action) => {
			if (name) {
				if (!bookmarks.has(name)) {
					mod.command.message(`Cannot found bookmark: ${name}, zone: ${mod.game.me.zone}`);
				} else if (action === "yes") {
					bookmarks.delete(name);
					mod.command.message(`Bookmark has removed: ${name}, zone: ${mod.game.me.zone}`);
					saveBookmarks();
					if (bookmarks.size !== 0) {
						teleportList();
					}
				} else if (action === "no") {
					teleportList();
				} else {
					const tmpData = [
						{ text: `<font color="#cccccc" size="+24">Do you want to remove bookmark &quot;${name}&quot; from zone ${mod.game.me.zone}?</font><br><br>` },
						{ text: "<font color=\"#fe6f5e\" size=\"+24\">[Yes]</font>", command: `just guiremove '${name}' yes` },
						{ text: "&nbsp;".repeat(4) },
						{ text: "<font color=\"#4de19c\" size=\"+24\">[No]</font>", command: `just guiremove '${name}' no` }
					];
					parseGui(tmpData, "<font color=\"#e0b0ff\">Confirm Deletion</font>");
				}
			}
		},
		blink: (distacne, zOffset) => blink(distacne ? Number(distacne) : 50, zOffset ? Number(zOffset) : 0),
		back: () => {
			if (lastLocation) {
				teleportInstant(lastLocation.loc.x, lastLocation.loc.y, lastLocation.loc.z, lastLocation.w);
			} else {
				mod.command.message("No last point saved!");
			}
		},
		up: zOffset => {
			if (zOffset) {
				const pos = needPosition();
				if (!pos) return;
				teleportInstant(pos.loc.x, pos.loc.y, pos.loc.z + Number(zOffset));
			}
		},
		down: zOffset => {
			if (zOffset) {
				const pos = needPosition();
				if (!pos) return;
				teleportInstant(pos.loc.x, pos.loc.y, pos.loc.z - Number(zOffset));
			}
		},
		x: (oper, xOffset) => {
			if (xOffset) {
				const pos = needPosition();
				if (!pos) return;
				switch (oper) {
					case "+":
						teleportInstant(pos.loc.x + Number(xOffset), pos.loc.y, pos.loc.z);
						break;
					case "-":
						teleportInstant(pos.loc.x - Number(xOffset), pos.loc.y, pos.loc.z);
						break;
				}
			}
		},
		y: (oper, yOffset) => {
			if (yOffset) {
				const pos = needPosition();
				if (!pos) return;
				switch (oper) {
					case "+":
						teleportInstant(pos.loc.x, pos.loc.y + Number(yOffset), pos.loc.z);
						break;
					case "-":
						teleportInstant(pos.loc.x, pos.loc.y - Number(yOffset), pos.loc.z);
						break;
				}
			}
		},
		z: (oper, zOffset) => {
			if (zOffset) {
				const pos = needPosition();
				if (!pos) return;
				switch (oper) {
					case "+":
						teleportInstant(pos.loc.x, pos.loc.y, pos.loc.z + Number(zOffset));
						break;
					case "-":
						teleportInstant(pos.loc.x, pos.loc.y, pos.loc.z - Number(zOffset));
						break;
				}
			}
		},
		$default: (x, y, z) => {
			if (!isNaN(x) && !isNaN(y) && !isNaN(z)) {
				teleportInstant(x, y, z);
			}
		}
	});

	try {
		mod.hook("S_REPLY_REQUEST_CONTRACT", 1, onShopReply);
	} catch (_) {}

	mod.hook("S_REQUEST_CONTRACT", 1, e => {
		contract = e.id;
		contractType = e.type;
		if (shopCheck && Number(e.type) === shopCheck.type) clearShopCheck();
		if (Number(e.type) === 9 && lastShopSend && lastShopSend.token === shopChain) {
			workingShop.set(lastShopSend.name, { target: lastShopSend.target, value: lastShopSend.value });
			// Remember a Highwatch NPC the server accepted, so opening it from elsewhere uses that one.
			const hubNpc = spawnedNpcs.find(s => String(s.gameId) === String(lastShopSend.target) && REMOTE_HUB_ZONES.has(s.huntingZoneId));
			if (hubNpc) persistHubShop(lastShopSend.name, lastShopSend.target, lastShopSend.value, hubNpc.huntingZoneId);
			shopChain++;
		}
		if (!debug) return;
		debugData.push(`   "type": ${e.type}`);
		debugData.forEach(data => {
			console.log(data);
			mod.command.message(data);
		});
		debugData = [];
	});

	mod.hook("C_PLAYER_LOCATION", 5, { order: Infinity }, event => {
		if (!mod.settings.circlewalk) return;
		walkW = Math.max(-3.14, Math.min(3.14, walkW + mod.settings.circle));
		if (walkW <= -3.14 || walkW >= 3.14) {
			walkW = -walkW;
		}
		if (event.type <= 1) {
			event.w = walkW;
			return true;
		}
	});

	mod.hook("C_PLAYER_LOCATION", 5, { order: Infinity }, event => {
		if (!mod.settings.backwalk) return;
		if (event.type <= 1) {
			event.w += 3.14;
			return true;
		}
	});

	mod.hook("S_PREPARE_RETURN_TO_LOBBY", 1, () => {
		if (mod.settings.lobby) {
			blockselectuser = true;
			mod.send("S_RETURN_TO_LOBBY", 1, {});
			return false;
		}
	});

	mod.hook("S_RETURN_TO_LOBBY", 1, () => {
		if (mod.settings.lobby) {
			blockselectuser = false;
			mod.hookOnce("S_GET_USER_LIST", "raw", () => false);
			return false;
		}
	});

	mod.hook("C_SELECT_USER", 1, event => {
		if (blockselectuser) {
			mod.clearInterval(blockselectusertimer);
			blockselectusertimer = mod.setInterval(() => {
				if (!blockselectuser) {
					mod.clearInterval(blockselectusertimer);
					mod.send("C_SELECT_USER", 1, event);
				}
			}, 1);
			mod.send("S_SELECT_USER", 2, {
				unk1: 0,
				unk2: 0,
				unk3: "0"
			});
			return false;
		}
	});

	mod.hook("S_ABNORMALITY_BEGIN", "*", { order: Infinity, filter: { fake: null } }, e => {
		if (mod.game.me.is(e.target) && drinkAbnormalities.includes(e.id) && mod.settings.drunk) return false;
		if (mod.settings.brooch && e.id === 301806) return false;
	});

	mod.hook("S_DIALOG", "*", e => {
		if (!e.buttons || !e.buttons.length || !mod.settings.fix) return;
		for (let i = 0; i < e.buttons.length; i++) {
			if ([1, 2, 3, 4, 5, 51, 53, 54, 55, 56, 63].includes(e.buttons[i].type)) e.buttons[i].type = 43;
		}
		e.type = 1;
		return true;
	});

	mod.hook("S_ACTION_END", 5, e => {
		if (!mod.game.me.is(e.gameId) || !mod.settings.backstep) return;
		if (e.skill.id == 380100 && mod.game.me.inCombat && mod.game.me.class === "priest") {
			mod.setTimeout(() => startSkill(310200), 0 / player.aspd
			);
		}
	});

	mod.hook("S_EVENT_GUIDE", 4, () => {
		if (mod.settings.spawnBuild)
			return false;
	});

	mod.hook("S_SPAWN_BUILD_OBJECT", 2, () => {
		if (mod.settings.spawnBuild)
			return false;
	});

	mod.hook("S_SPAWN_NPC", 11, event => {
		if (mod.settings.spawnBuild && event.huntingZoneId == 183 && (event.templateId == 9001 || event.templateId == 9002 || event.templateId == 9003)) return false;
	});

	mod.hook("S_PLAY_MOVIE", 1, event => {
		if (mod.settings.blockscene) {
			mod.send("C_END_MOVIE", 1, { unk: 1, ...event });
			return false;
		}
	});

	mod.hook("S_VOTE_RESET_ALL_DUNGEON", 1, () => {
		if (!mod.settings.autoreset) return;
		mod.setTimeout(() =>
			mod.send("C_VOTE_RESET_ALL_DUNGEON", 1, {
				accept: true
			}), 500);
	});

	mod.hook("S_VOTE_DISMISS_PARTY", 1, () => {
		if (!mod.settings.autoreset) return;
		mod.setTimeout(() =>
			mod.send("C_VOTE_DISMISS_PARTY", 1, {
				accept: true
			}), 5000);
	});

	mod.hook("S_BEGIN_THROUGH_ARBITER_CONTRACT", 1, e => {
		if (mod.settings.autoaccept && !mod.game.me.inDungeon) {
			mod.send("C_REPLY_THROUGH_ARBITER_CONTRACT", 1, {
				type: e.type,
				id: e.id,
				response: 1,
				recipient: e.sender
			});
		}
	});

	mod.hook("S_LOAD_TOPO", 3, e => {
		if (mod.settings.ggreset && e.zone === 9714) {
			mod.send("C_RESET_ALL_DUNGEON", 1, {});
		}
		if (mod.settings.aeromanual) {
			meteo();
		}
	});

	mod.hook("S_START_ACTION_SCRIPT", "*", event => {
		if (mod.settings.blockscene && [40003, 60029801, 9782001, 9783001, 9783003, 9794001, 9794002, 9794004, 9794005, 9794006].includes(event.script)) return false;
	});

	mod.hook("S_CURRENT_CHANNEL", 2, event => {
		currentChannel = event;
	});

	mod.hook("C_USE_ITEM", 3, event => {
		if (!mod.settings.openbox) return;
		if (!opening) {
			gachaId = event.id;
			mod.hookOnce("S_REQUEST_CONTRACT", "*", (e) => {
				if ([33, 44, 53].includes(e.type)) {
					opening = true;
					openGacha(gachaId);
					if (mod.game.inventory.getTotalAmount(gachaId) >= 5) {
						mod.command.message("Opening. Click the item again to stop.");
					}
				}
			});
		} else {
			opening = false;
			openGacha(gachaId);
			gachaId = null;
			mod.command.message("Stopped.");
			return false;
		}
	});

	mod.hook("S_GACHA_START", 2, () => {
		if (!mod.settings.openbox) return;
		if (opening && gachaId !== null) {
			gacha = true;
			openGacha(gachaId);
		}
		return false;
	});

	mod.hook("S_RESULT_EVENT_SEED", 2, () => {
		if (!mod.settings.openbox) return;
		if (opening && gachaId !== null) {
			openGacha(gachaId);
		}
	});

	// /////////////////////
	// //// FUNCTION ///////
	// /////////////////////

	function meteo() {
		if (mod.settings.aero === "normal") {
			mod.send("S_START_ACTION_SCRIPT", 3, {
				gameId: mod.game.me.gameId,
				script: 105,
				unk2: 0
			});
		} else {
			const aeroSet = weather[mod.settings.aero] || weather.normal;
			mod.send("S_AERO", 1, {
				enabled: true,
				blendTime: 1,
				aeroSet: aeroSet
			});
		}
	}

	function openGacha(id) {
		if (opening && mod.game.inventory.getTotalAmount(id) >= 1) {
			if (gacha) {
				mod.send("C_GACHA_TRY", mod.majorPatchVersion <= 93 ? 1 : 2, { id: contract, amount: 1 });
				mod.hookOnce("S_GACHA_END", mod.majorPatchVersion <= 93 ? 1 : "*", () => {
					mod.setTimeout(() => (mod.majorPatchVersion <= 93 ?
						useItem(id) :
						openGacha(id)), mod.settings.boxdelay);
					return false;
				});
			} else {
				mod.setTimeout(() => useItem(id), mod.settings.boxdelay);
			}
		} else {
			if (gacha) {
				if (mod.majorPatchVersion >= 93) {
					mod.send("C_GACHA_CANCEL", 1, { id: contract });
				}
				mod.send("C_CANCEL_CONTRACT", 1, { type: contractType, id: contract });
				mod.hookOnce("S_CANCEL_CONTRACT", 1, () => {
					opening = false; gacha = false;
					if (mod.game.inventory.getTotalAmount(id) < 1) {
						gachaId = null;
						mod.command.message("Finished opening.");
					}
				});
			} else {
				opening = false;
				if (mod.game.inventory.getTotalAmount(id) < 1) {
					gachaId = null;
					mod.command.message("Finished opening.");
				}
			}
		}
	}

	function changeChannel(newChannel) {
		// Until the server sends S_CURRENT_CHANNEL the zone is unknown, and the request would name zone 0.
		if (!currentChannel) {
			mod.command.message("Channel not known yet: try again after the next loading screen.");
			return;
		}
		if (currentChannel.channel > 20) return;
		if (newChannel == 0) newChannel = 10;
		if (newChannel == currentChannel.channel) {
			console.log("You already on this channel.");
			return;
		}
		newChannel -= 1;
		mod.send("C_SELECT_CHANNEL", 1, {
			unk: 1,
			zone: currentChannel.zone,
			channel: newChannel
		});
	}

	function dropHp(percent) {
		if (!locationEvent) return;
		isDrop = true;
		mod.send("C_PLAYER_LOCATION", 5, { ...locationEvent, loc: locationEvent.loc.addN({ z: 400 + percent * (mod.game.me.race === "castanic" ? 20 : 10) }), type: 2 });
		mod.send("C_PLAYER_LOCATION", 5, Object.assign(locationEvent, { type: 7 }));
		isDrop = false;
	}

	function currentPosition() {
		return locationEvent || spawnLocation;
	}

	// Commands that move from the current spot say so in chat when there is none yet, instead of
	// throwing (a throw from a hotkey reached Electron and showed an error box).
	function needPosition() {
		const pos = currentPosition();
		if (!pos) mod.command.message(NO_POSITION);
		return pos;
	}

	function teleportInstant(x, y, z, w = null) {
		const pos = needPosition();
		if (!pos) return;
		mod.send("S_INSTANT_MOVE", 3, {
			gameId: mod.game.me.gameId,
			loc: new Vec3(x, y, z),
			w: w || pos.w
		});
		lastLocation = {
			loc: pos.loc,
			w: pos.w
		};
	}

	function readBookmarks(id) {
		try {
			delete require.cache[require.resolve(path.join(__dirname, "bookmark", `${id}.json`))];
			return new Map(Object.entries(require(path.join(__dirname, "bookmark", `${id}.json`))));
		} catch (err) {
			return null;
		}
	}

	function loadZone(zone) {
		const bookmarksData = readBookmarks(zone);
		if (bookmarksData) {
			bookmarks = bookmarksData;
		} else {
			bookmarks = new Map();
		}
	}

	function saveBookmarks() {
		if (!fs.existsSync(path.join(__dirname, "bookmark"))) {
			fs.mkdirSync(path.join(__dirname, "bookmark"));
		}
		fs.writeFileSync(path.join(__dirname, "bookmark", `${mod.game.me.zone}.json`), JSON.stringify(Object.fromEntries(bookmarks), null, 2));
	}

	function teleportList() {
		if (bookmarks.size === 0) return;
		const tempData = [
			{ text: "&nbsp;".repeat(180) },
			{ text: "<font color=\"#9966cc\" size=\"+24\">[back]</font>", command: "m $Loger" },
			{ text: "<font size=\"+4\"><br></font>" }
		];
		bookmarks.forEach((bookmarkData, bookmarkName) => {
			tempData.push(
				{ text: "&nbsp;".repeat(2) },
				{ text: "<font color=\"#fe6f5e\" size=\"+18\">[x]</font>", command: `just guiremove '${bookmarkName}'` },
				{ text: "&nbsp;".repeat(6) },
				{ text: `<font color="#4de19c" size="+38">${bookmarkName}</font><br>`, command: `just to '${bookmarkName}'` }
			);
		});
		parseGui(tempData, `<font color="#e0b0ff">${"Teleport List"} [${mod.game.me.zone}]</font>`);
	}

	function parseGui(array, title) {
		let body = "";
		try {
			array.forEach(data => {
				if (body.length >= 20000)
					throw "GUI data limit exceeded, some values may be missing.";
				if (data.command)
					body += `<a href="admincommand:/@${data.command};">${data.text}</a>`;
				else if (!data.command)
					body += `${data.text}`;
				else
					return;
			});
		} catch (e) {
			body += e;
		}
		mod.send("S_ANNOUNCE_UPDATE_NOTIFICATION", 1, { id: 0, title, body });
	}

	function blink(distacne, zOffset) {
		const pos = needPosition();
		if (!pos) return;
		teleportInstant(
			(Math.cos(pos.w) * distacne) + pos.loc.x,
			(Math.sin(pos.w) * distacne) + pos.loc.y,
			pos.loc.z + zOffset,
			pos.w
		);
	}

	function toTurnRate(value, fallback) {
		if (typeof value === "string") value = value.trim() === "" ? NaN : Number(value);
		return typeof value === "number" && Number.isFinite(value) ? value : fallback;
	}

	function jsonRequire(data) {
		delete require.cache[require.resolve(data)];
		return require(data);
	}

	function show(page = null, options = null) {
		const silent = !!(options && options.silent);
		if (page === "dang" && !silent) {
			dangShownAt = Date.now();
			requestVanguardList();
		}
		const categories = page === "dang"
			? buildDungeonPage()
			: (menu.pages !== undefined && menu.pages[page] ? menu.pages[page] : menu.categories);
		const tmpData = [];
		if (page !== null) {
			tmpData.push(
				{ text: "<font color=\"#9966cc\" size=\"+20\">[Back]</font>", command: COMMAND },
				{ text: "<br>" }
			);
		}
		Object.keys(categories).forEach(category => {
			tmpData.push(
				{ text: `<font color="#cccccc" size="+22">${category}</font>` },
				{ text: "<br>" }
			);
			categories[category].forEach(menuEntry => {
				if (menuEntry.class) {
					const classes = (Array.isArray(menuEntry.class) ? menuEntry.class : [menuEntry.class]);
					if (!classes.includes(mod.game.me.class)) {
						return;
					}
				}
				if (menuEntry.ifcmd && !mod.command.base.hooks.has(menuEntry.ifcmd.toLocaleLowerCase())) {
					return;
				}
				if (menuEntry.ifnocmd && mod.command.base.hooks.has(menuEntry.ifnocmd.toLocaleLowerCase())) {
					return;
				}
				if (!menuEntry.command || !menuEntry.name) {
					tmpData.push({ text: "<br>" });
					return;
				}
				const commandParts = menuEntry.command.split(" ");
				let available = mod.command.base.hooks.has(commandParts[0]);
				if (commandParts[0].toLocaleLowerCase() === COMMAND && commandParts[1] !== undefined && commandParts[1].toLocaleLowerCase() === "use") {
					available = false;
					const items = mod.game.inventory.findAll(parseInt(commandParts[2]));
					if (items.length !== 0) {
						available = items[0].amount > 0;
					}
				}
				if (available) {
					tmpData.push(
						{ text: "&nbsp;&nbsp;&nbsp;&nbsp;" },
						{ text: `<font color="${
							menuEntry.color || "#4de19c"}" size="+${
							menuEntry.size || "20"}">[${
							menuEntry.name || menuEntry.command}]</font>`,
						command: `${menuEntry.command}` }
					);
				} else {
					tmpData.push(
						{ text: "&nbsp;&nbsp;&nbsp;&nbsp;" },
						{ text: `<font color="#777777" size="+${
							menuEntry.size || "20"}">[${
							menuEntry.name || menuEntry.command}]</font>` }
					);
				}
			});
			tmpData.push(
				{ text: "<font size=\"+2\"><br><br></font>" }
			);
		});
		const command = page ? `${COMMAND} $${page}` : COMMAND;
		tmpData.push(
			{ text: "<br>" },
			{ text: "<font color=\"#9966cc\" size=\"+15\">[Reload]</font>", command: `proxy reload proxy-menu; ${command}` },
			{ text: "&nbsp;&nbsp;&nbsp;&nbsp;" },
			{ text: "&nbsp;&nbsp;&nbsp;&nbsp;" },
			{ text: `<font color="#dddddd" size="+18">${moment().tz("Europe/Berlin").format("HH:mm z")} / ${moment().tz("Europe/Kiev").format("HH:mm z")}/ ${moment().tz("Europe/Moscow").format("HH:mm z")}</font>` }
		);
		parse(tmpData, "<font>Menu</font>");
	}

	function useItem(id) {
		if (!player) return;
		mod.send("C_USE_ITEM", 3, {
			gameId: mod.game.me.gameId,
			id: id,
			amount: 1,
			loc: player.loc,
			w: player.loc.w,
			unk4: true
		});
	}

	function startSkill(id) {
		mod.send("C_START_SKILL", 7, {
			skill: {
				reserved: 0,
				npc: false,
				type: 1,
				huntingZoneId: 0,
				id: `${id}`
			},
			w: player.loc.w,
			loc: player.loc,
			dest: {
				x: 0,
				y: 0,
				z: 0
			},
			unk: true,
			moving: false,
			continue: false,
			target: "0",
			unk2: false
		});
	}

	const DUNGEON_QUEST_FALLBACKS = {
		3107: [2206, 2152]
	};

	let teleportBusy = false;

	function rememberDungeonQuest(quest, instance) {
		const q = Number(quest);
		const inst = Number(instance);
		if (!q || !inst) return;
		if (!mod.settings.dungeonQuests) mod.settings.dungeonQuests = {};
		if (!mod.settings.dungeonInstances) mod.settings.dungeonInstances = {};
		mod.settings.dungeonQuests[String(inst)] = q;
		mod.settings.dungeonInstances[String(q)] = inst;
		liveInstanceIds.add(inst);
		saveServerDungeons();
	}

	function requestVanguardList() {
		try {
			mod.send("C_AVAILABLE_EVENT_MATCHING_LIST", 1, { unk: 0 });
		} catch (_) {}
	}

	function getQueryData() {
		if (typeof mod.queryData === "function") return (...args) => mod.queryData(...args);
		if (mod.clientInterface && typeof mod.clientInterface.queryData === "function") {
			return (...args) => mod.clientInterface.queryData(...args);
		}
		return null;
	}

	// One button per dungeon: "Corrupted Skynest (Hard) Entrance" -> "Corrupted Skynest",
	// "Forbidden Arena [Nightmare Undying Warlord]" -> "Forbidden Arena [Undying Warlord]".
	function cleanDungeonName(name) {
		return String(name || "")
			.replace(/<[^>]+>/g, "")
			.replace(/\s*\((?:hard(?:\s*mode)?|normal(?:\s*mode)?|hm|nm|easy|solo|guide|extreme|\d+-person)\)\s*/gi, " ")
			.replace(/\bnightmare\s+/gi, "")
			.replace(/\s*-\s*(?:hm|nm|hard|normal|guide).*$/i, "")
			.replace(/\s+(?:hard|normal)(?:\s+mode)?\s*$/i, "")
			.replace(/\s+entrance\s*$/i, "")
			.replace(/\s+/g, " ")
			.trim();
	}

	function isHardDungeonName(name) {
		return /\(\s*hard|\bhard(?:\s+mode)?\b|\bhm\b|\bnightmare\b/i.test(String(name || ""));
	}

	function dungeonLabel(info) {
		if (!info) return "";
		const cleaned = cleanDungeonName(info.sheet || "");
		if (cleaned && !/^dungeon\s+\d+$/i.test(cleaned)) return cleaned;
		const known = dungeonData.displayName(info.instance, "");
		if (known && !/^dungeon\s+\d+$/i.test(known)) return known;
		return "";
	}

	async function loadStoreTeleportLevel() {
		const queryData = getQueryData();
		if (!queryData) return;
		try {
			const result = await queryData("/EventMatching/ReputationStoreTeleport/", [], false, false, ["minLevel"]);
			const row = Array.isArray(result) ? result[0] : result;
			storeTeleportMinLevel = Number(row && row.attributes && row.attributes.minLevel) || 0;
		} catch (_) {}
	}

	// The server ignores C_REQUEST_REPUTATION_STORE_TELEPORT without any answer below
	// ReputationStoreTeleport minLevel (65 on this server), so say so when nothing happens.
	function vanguardStoreTeleport() {
		if (storeTeleportBusy) return;
		storeTeleportBusy = true;
		let timer = null;
		const zoneHook = mod.hook("S_LOAD_TOPO", "raw", () => { end(true); });
		function end(moved) {
			if (!storeTeleportBusy) return;
			storeTeleportBusy = false;
			if (timer) mod.clearTimeout(timer);
			try { mod.unhook(zoneHook); } catch (_) {}
			if (moved) return;
			const level = myLevel();
			if (storeTeleportMinLevel && level && level < storeTeleportMinLevel)
				mod.command.message(`City (Vanguard store) needs level ${storeTeleportMinLevel}. This character is level ${level}.`);
			else
				mod.command.message("The server didn't move you to the Vanguard store.");
		}
		timer = mod.setTimeout(() => end(false), 1500);
		mod.send("C_REQUEST_REPUTATION_STORE_TELEPORT", 2);
	}

	async function loadClientDungeonEvents() {
		const queryData = getQueryData();
		if (!queryData) return;
		loadStoreTeleportLevel();
		clientEvents.clear();
		const byZone = new Map();
		for (const type of ["Dungeon", "SoloDungeon"]) {
			try {
				const result = await queryData("/EventMatching/EventGroup/Event@type=?", [type], true, true, ["id", "questId", "type", "requiredItemLevel"]);
				(result || []).forEach(entry => {
					const eventId = Number(entry.attributes && entry.attributes.id);
					if (!eventId) return;
					const action = (entry.children || []).find(child => child.name === "Action");
					const actionType = String(action && action.attributes && action.attributes.type || "").toLowerCase();
					if (actionType && actionType !== "matching" && actionType !== "teleport") return;
					const targetList = (entry.children || []).find(child => child.name === "TargetList");
					const target = targetList && (targetList.children || []).find(child => child.name === "Target");
					const zoneId = Number(target && target.attributes && target.attributes.id) || 0;
					if (!zoneId) return;
					clientEvents.set(eventId, {
						quest: eventId,
						instance: zoneId,
						sheet: "",
						hard: false,
						ilvl: entry.attributes && entry.attributes.requiredItemLevel
					});
					if (!byZone.has(zoneId)) byZone.set(zoneId, []);
					byZone.get(zoneId).push(eventId);
				});
			} catch (_) {}
		}
		try {
			const zones = [...byZone.keys()];
			if (zones.length) {
				const names = await queryData("/StrSheet_Dungeon/String@id=?", [zones], true);
				(names || []).forEach(row => {
					const zoneId = Number(row.attributes && row.attributes.id);
					const sheet = row.attributes && row.attributes.string;
					if (!sheet) return;
					(byZone.get(zoneId) || []).forEach(eventId => {
						const info = clientEvents.get(eventId);
						if (!info) return;
						info.sheet = sheet;
						info.hard = isHardDungeonName(sheet);
					});
				});
			}
		} catch (_) {}
		if (debug) mod.command.message(`Client dungeon data: ${clientEvents.size} events`);
		applyServerDungeons();
	}

	function instanceForQuest(quest) {
		const q = Number(quest);
		const learned = Number(mod.settings.dungeonInstances && mod.settings.dungeonInstances[String(q)]);
		if (learned) return learned;
		const client = clientEvents.get(q);
		if (client && client.instance) return client.instance;
		const catalog = dungeonData.findByQuest(q)[0];
		return catalog ? catalog.instance : 0;
	}

	function questMapsToInstance(quest, instance) {
		const inst = Number(instance);
		const q = Number(quest);
		const client = clientEvents.get(q);
		if (client && Number(client.instance) === inst) return true;
		const family = dungeonData.familyFor(inst);
		if (family && (family.quests || []).some(id => dungeonData.variants(id).includes(q))) return true;
		return dungeonData.findByQuest(q).some(entry => {
			const found = dungeonData.familyFor(entry.instance, entry.name);
			return found.instances && found.instances.includes(inst);
		});
	}

	function menuButton(entry) {
		return {
			command: `m et ${entry.quest} ${entry.instance}`,
			name: entry.name,
			color: entry.color || dungeonData.C.y
		};
	}

	function addMenuBreak(list) {
		if (list.length && list[list.length - 1].command) list.push({});
	}

	function familyInstances(instance, name) {
		const family = dungeonData.familyFor(instance, name);
		const list = (family.instances || []).map(Number).filter(id => id > 0);
		if (!list.length && Number(instance) > 0) list.push(Number(instance));
		return list;
	}

	function instanceKnownOnServer(instance) {
		const inst = Number(instance);
		if (liveInstanceIds.has(inst)) return true;
		let known = false;
		clientEvents.forEach((info, quest) => {
			if (Number(info.instance) !== inst) return;
			if (!liveQuestIds.size || dungeonData.resolveLiveQuest([Number(quest)], liveQuestIds))
				known = true;
		});
		return known;
	}

	// One entry per dungeon name (normal and hard together), preferring a non-hard event.
	function groupDungeons(ids, color) {
		const byName = new Map();
		ids.forEach(id => {
			const eventId = Number(id);
			const info = clientEvents.get(eventId);
			if (!info) return;
			const name = dungeonLabel(info);
			if (!name) return;
			const key = name.toLowerCase();
			const prev = byName.get(key);
			const next = {
				quest: eventId,
				instance: Number(info.instance),
				name,
				hard: !!info.hard,
				color
			};
			if (!prev || (prev.hard && !next.hard)) byName.set(key, next);
		});
		return byName;
	}

	// Dungeons this server listed for your other characters (or for this one earlier) that are
	// not in this character's list now, seen at or below this character's level.
	function otherSeenDungeonIds() {
		const level = myLevel();
		const seen = seenDungeons();
		return Object.keys(seen).map(Number).filter(id =>
			id > 0 && !liveQuestIds.has(id) && !(level && Number(seen[id]) > level));
	}

	function dungeonButtons(byName) {
		const items = [];
		Array.from(byName.values())
			.sort((a, b) => a.name.localeCompare(b.name))
			.forEach(entry => {
				addMenuBreak(items);
				items.push(menuButton(entry));
			});
		return items;
	}

	// The list refreshes by itself: at login and every time this page opens (show("dang")).
	function buildDungeonPage() {
		loadServerDungeons();
		const mine = groupDungeons(Array.from(liveQuestIds), null);
		const others = groupDungeons(otherSeenDungeonIds(), dungeonData.C.lg);
		mine.forEach((_, key) => others.delete(key));
		const page = {
			Vanguard: [{
				command: "m tohw",
				name: "City (Vanguard store)",
				color: dungeonData.C.o
			}]
		};
		if (mine.size) page["On this server"] = dungeonButtons(mine);
		if (others.size) page["Other dungeons on this server"] = dungeonButtons(others);
		return page;
	}

	function sendEventTeleport(quest, instance) {
		mod.send("C_REQUEST_EVENT_MATCHING_TELEPORT", 0, {
			unk1: 0,
			quest: Number(quest) || 0,
			instance: Number(instance) || 0,
			unk2: 0,
			unk3: 0
		});
	}

	function eventTeleport(quest, instance) {
		const inst = Number(instance);
		const primary = Number(quest);
		if (!inst) return;
		if (teleportBusy) return;

		if (!mod.settings.dungeonQuests) mod.settings.dungeonQuests = {};
		const clicked = clientEvents.get(primary);
		const label = dungeonLabel(clicked) || dungeonData.displayName(inst);
		const pairs = [];
		const addPair = (questId, instanceId) => {
			const q = Number(questId);
			const i = Number(instanceId);
			if (!Number.isFinite(q) || q <= 0 || !Number.isFinite(i) || i <= 0) return;
			if (pairs.some(pair => pair.quest === q && pair.instance === i)) return;
			pairs.push({ quest: q, instance: i });
		};
		// Same dungeon, normal before hard: this character's Vanguard list first, then events this
		// server listed for other characters, then the client's other events for it (the server
		// ignores events it doesn't have, without an answer).
		const wanted = String(label || "").toLowerCase();
		const isWanted = info => !!wanted && !!info && dungeonLabel(info).toLowerCase() === wanted;
		const addSameName = ids => {
			const list = [];
			ids.forEach(id => {
				const info = clientEvents.get(Number(id));
				if (!isWanted(info)) return;
				list.push({ quest: Number(id), instance: Number(info.instance), hard: !!info.hard });
			});
			list.sort((a, b) => Number(a.hard) - Number(b.hard));
			list.forEach(entry => addPair(entry.quest, entry.instance));
		};
		const inList = Array.from(liveQuestIds).some(id => isWanted(clientEvents.get(Number(id))));
		addSameName(Array.from(liveQuestIds));
		addSameName(Object.keys(seenDungeons()));
		addSameName(Array.from(clientEvents.keys()));
		if (!pairs.length && clicked) addPair(primary, clicked.instance);
		if (!pairs.length) addPair(primary, inst);
		if (pairs.length > MAX_TELEPORT_TRIES) pairs.length = MAX_TELEPORT_TRIES;

		teleportBusy = true;
		let step = 0;
		let done = false;
		let timer = null;

		const finish = (ok) => {
			if (done) return;
			done = true;
			teleportBusy = false;
			if (timer) {
				mod.clearTimeout(timer);
				timer = null;
			}
			try { mod.unhook(zoneHook); } catch (_) {}
			if (ok) {
				const used = pairs[Math.max(0, step - 1)];
				if (used) rememberDungeonQuest(used.quest, used.instance);
			} else {
				const what = label || "Dungeon teleport";
				mod.command.message(inList
					? `${what}: the server didn't teleport you.`
					: `${what}: the server didn't teleport you. Your item level is probably too low for it.`);
			}
		};

		const zoneHook = mod.hook("S_LOAD_TOPO", "raw", () => {
			finish(true);
		});

		const tryOne = () => {
			if (done) return;
			if (step >= pairs.length) {
				finish(false);
				return;
			}
			sendEventTeleport(pairs[step].quest, pairs[step].instance);
			step += 1;
			timer = mod.setTimeout(tryOne, 450);
		};

		tryOne();
	}

	// Electron's register() returns false when the combo is taken (by another program, or by the
	// Proxy Menu of a second game window): only combos registered here are kept, and later removed.
	function registerHotkey(keybind, callback) {
		if (!globalShortcut || !keybind) return false;
		const registered = globalShortcut.register(keybind, () => {
			try {
				callback();
			} catch (e) {
				try {
					mod.command.message(`Error running hotkey ${keybind}`);
				} catch (_) {}
				mod.error(e);
			}
		});
		if (registered) keybinds.add(keybind);
		return registered;
	}

	function bindHotkeys(categories, taken) {
		Object.keys(categories).forEach(category =>
			Object.keys(categories[category]).forEach(command => {
				if (categories[category][command].keybind) {
					try {
						if (!registerHotkey(categories[category][command].keybind, () =>
							mod.command.exec(categories[category][command].command)
						) && globalShortcut) taken.push(categories[category][command].keybind);
					} catch (e) {}
				}
			})
		);
	}

	function parse(array, title) {
		let body = "";
		try {
			array.forEach(data => {
				if (body.length >= 20000)
					throw "GUI data limit exceeded, some values may be missing.";
				if (data.command)
					body += `<a href="admincommand:/@${data.command};">${data.text}</a>`;
				else if (!data.command)
					body += `${data.text}`;
				else
					return;
			});
		} catch (e) {
			body += e;
		}
		mod.send("S_ANNOUNCE_UPDATE_NOTIFICATION", 1, { id: 0, title, body });
	}

	this.saveState = () => ({
		premiumAvailable,
		locationBookSlot
	});

	this.loadState = state => {
		premiumAvailable = state.premiumAvailable;
		locationBookSlot = state.locationBookSlot || null;
	};

	this.destructor = () => {
		if (globalShortcut) keybinds.forEach(keybind => globalShortcut.unregister(keybind));
		mod.command.remove(COMMAND);
		if (changeZoneEvent) {
			mod.game.me.off("change_zone", changeZoneEvent);
		}
		if (gearWarningEvent) {
			mod.game.me.off("change_zone", gearWarningEvent);
		}
		enterGameEvents.forEach(fn => mod.game.off("enter_game", fn));
		enterGameEvents.length = 0;
	};
};