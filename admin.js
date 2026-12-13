// Админ-панель Pixel Ferma: HTML поверх игры. Открывается из настроек только у админа,
// и каждый запрос сервер всё равно проверяет по нику из подписанных данных Telegram.
(function () {
	var API = "", AUTH = "", root = null;

	function req(method, path, body) {
		return fetch(API + path, {
			method: method,
			headers: { Authorization: AUTH, "Content-Type": "application/json" },
			body: body === undefined ? undefined : JSON.stringify(body),
		}).then(function (r) {
			return r.json().then(function (d) {
				if (!r.ok) throw new Error(d.error || ("HTTP " + r.status));
				return d;
			});
		});
	}

	function h(tag, attrs, kids) {
		var e = document.createElement(tag);
		for (var k in attrs || {}) {
			if (k === "on") for (var ev in attrs.on) e.addEventListener(ev, attrs.on[ev]);
			else if (k === "text") e.textContent = attrs[k];
			else if (k === "html") e.innerHTML = attrs[k];
			else e.setAttribute(k, attrs[k]);
		}
		(kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
		return e;
	}

	var CSS = "#pfa{position:fixed;inset:0;z-index:99999;background:rgba(20,12,8,.78);font:14px/1.35 -apple-system,Segoe UI,Roboto,sans-serif;color:#3a2620;overflow:auto;-webkit-overflow-scrolling:touch}" +
		"#pfa .wrap{max-width:520px;margin:0 auto;padding:12px 10px 60px}" +
		"#pfa .top{display:flex;align-items:center;gap:8px;position:sticky;top:0;background:#34609c;color:#fff;padding:10px 12px;border-radius:8px;margin-bottom:10px;z-index:2}" +
		"#pfa .top b{flex:1;font-size:17px}" +
		"#pfa .card{background:#f4e8c8;border:3px solid #6b4428;border-radius:8px;padding:10px;margin-bottom:10px}" +
		"#pfa h3{margin:0 0 8px;font-size:15px;color:#6b4428}" +
		"#pfa .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}" +
		"#pfa .stat{background:#fbf3dc;border:2px solid #d8c8a0;border-radius:6px;padding:6px;text-align:center}" +
		"#pfa .stat b{display:block;font-size:18px;color:#3a2620}#pfa .stat span{font-size:11px;color:#6b4428}" +
		"#pfa input,#pfa textarea,#pfa select{width:100%;box-sizing:border-box;padding:8px;border:2px solid #9a6a3e;border-radius:6px;background:#fffaf0;font:inherit;color:#3a2620;margin:3px 0}" +
		"#pfa textarea{min-height:110px;resize:vertical}" +
		"#pfa .row{display:flex;gap:6px;align-items:center}#pfa .row>*{flex:1}" +
		"#pfa button{border:0;border-bottom:3px solid rgba(0,0,0,.3);border-radius:6px;padding:9px 10px;font:600 14px inherit;color:#fff;background:#5c9c40;margin:3px 0;cursor:pointer}" +
		"#pfa button.blue{background:#4a86c8}#pfa button.red{background:#c4503c}#pfa button.wood{background:#9a6a3e}#pfa button.gray{background:#a09888}" +
		"#pfa .task{background:#fbf3dc;border:2px solid #d8c8a0;border-radius:6px;padding:7px;margin:5px 0}" +
		"#pfa .task .t{font-weight:600}#pfa .muted{color:#7a6a58;font-size:12px}" +
		"#pfa .msg{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);background:#3a2620;color:#fff;padding:9px 14px;border-radius:8px;z-index:3;max-width:90%}" +
		"#pfa label{font-size:12px;color:#6b4428}#pfa .chk{display:flex;gap:8px;align-items:center}#pfa .chk input{width:auto}";

	function toast(text, bad) {
		var m = h("div", { class: "msg", text: text });
		if (bad) m.style.background = "#c4503c";
		root.appendChild(m);
		setTimeout(function () { m.remove(); }, 3200);
	}

	function fail(e) { toast("Ошибка: " + e.message, true); }

	function input(ph, val, type) {
		return h("input", { placeholder: ph, value: val == null ? "" : String(val), type: type || "text" });
	}

	function fmtDate(t) {
		if (!t) return "—";
		var d = new Date(t * 1000);
		return d.toLocaleDateString() + " " + d.toLocaleTimeString().slice(0, 5);
	}

	// ------------------------------------------------------------ разделы
	var body;

	function render() {
		body.innerHTML = "";
		body.appendChild(h("div", { class: "muted", text: "Загрузка…" }));
		Promise.all([req("GET", "/api/admin/stats"), req("GET", "/api/admin/tasks")]).then(function (r) {
			body.innerHTML = "";
			statsCard(r[0]);
			subCard(r[0]);
			tasksCard(r[1].tasks);
			postCard(r[0]);
			giftCard();
			playerCard();
		}).catch(fail);
	}

	function statsCard(s) {
		var p = s.players || {}, st = s.stars || {};
		var items = [
			[p.total, "игроков"], [p.active24, "активны 24ч"], [p.active7, "активны 7д"],
			[p.new24, "новых 24ч"], [p.new7, "новых 7д"], [p.reachable, "бот может писать"],
			[st.total, "звёзд всего"], [st.day24, "звёзд 24ч"], [s.subs, "бонус за подписку"],
			[s.refs, "пришли по ссылке"],
		];
		var g = h("div", { class: "grid" }, items.map(function (x) {
			return h("div", { class: "stat" }, [h("b", { text: String(x[0] || 0) }), h("span", { text: x[1] })]);
		}));
		var top = h("div", { class: "muted" }, ["Топ: " + (s.top || []).map(function (t) {
			return t.name + (t.username ? " (@" + t.username + ")" : "") + " ур." + t.level;
		}).join(", ")]);
		body.appendChild(h("div", { class: "card" }, [h("h3", { text: "📊 Статистика" }), g, h("div", { style: "height:6px" }), top]));
	}

	function subCard(s) {
		var set = s.settings || {};
		var on = h("input", { type: "checkbox" });
		on.checked = !!set.sub_on;
		var ch = input("канал: pixelferma или t.me/pixelferma", set.sub_channel);
		var bonus = input("бонус монет за подписку", set.sub_bonus, "number");
		var warn = s.bot_in_channel === false
			? h("div", { style: "color:#c4503c;font-weight:600", text: "⚠️ Бот не админ канала: проверка подписки не работает, окно не будет мешать игрокам. Добавь @PixelFermaBot админом канала." })
			: s.bot_in_channel === true ? h("div", { style: "color:#3f7a2a", text: "✅ Бот — админ канала, проверка работает" }) : null;
		body.appendChild(h("div", { class: "card" }, [
			h("h3", { text: "📢 Обязательная подписка" }),
			h("label", { class: "chk" }, [on, "Требовать подписку при входе в игру"]),
			h("label", { text: "Канал" }), ch,
			h("label", { text: "Бонус за подписку (монеты, один раз)" }), bonus,
			warn,
			h("button", { text: "Сохранить", on: { click: function () {
				req("POST", "/api/admin/settings", { sub_on: on.checked, sub_channel: ch.value, sub_bonus: Number(bonus.value) || 0 })
					.then(function () { toast("Сохранено"); render(); }).catch(fail);
			} } }),
		]));
	}

	function tasksCard(tasks) {
		var list = h("div");
		tasks.forEach(function (t) {
			var lim = t.max_count ? t.done_count + " / " + t.max_count : t.done_count + " / ∞";
			list.appendChild(h("div", { class: "task" }, [
				h("div", { class: "t", text: (t.active ? "🟢 " : "⚪ ") + t.title }),
				h("div", { class: "muted", text: (t.kind === "channel" ? "Подписка " : "Ссылка ") + t.url + " · +" + t.coins + " монет · выполнили " + lim }),
				h("div", { class: "row" }, [
					h("button", { class: "wood", text: "Изменить", on: { click: function () { taskForm(t); } } }),
					h("button", { class: t.active ? "gray" : "", text: t.active ? "Выключить" : "Включить", on: { click: function () {
						req("POST", "/api/admin/task", Object.assign({}, t, { active: !t.active })).then(render).catch(fail);
					} } }),
					h("button", { class: "red", text: "Удалить", on: { click: function () {
						if (confirm("Удалить задание «" + t.title + "»?")) req("POST", "/api/admin/task/delete", { id: t.id }).then(render).catch(fail);
					} } }),
				]),
			]));
		});
		if (!tasks.length) list.appendChild(h("div", { class: "muted", text: "Заданий пока нет" }));
		var formBox = h("div", { id: "pfa-taskform" });
		body.appendChild(h("div", { class: "card" }, [
			h("h3", { text: "🤝 Задания партнёров" }), list,
			h("button", { class: "blue", text: "+ Новое задание", on: { click: function () { taskForm(null); } } }),
			formBox,
		]));
	}

	function taskForm(t) {
		t = t || { kind: "channel", title: "", url: "", coins: 200, max_count: 0, sort: 0, active: true };
		var box = document.getElementById("pfa-taskform");
		box.innerHTML = "";
		var kind = h("select", {}, [
			h("option", { value: "channel", text: "Подписка на канал (проверяет бот)" }),
			h("option", { value: "link", text: "Просто ссылка (YouTube, сайт, бот)" }),
		]);
		kind.value = t.kind;
		var title = input("Название: Подпишись на канал …", t.title);
		var url = input("Ссылка: https://t.me/канал", t.url);
		var coins = input("Монеты за выполнение", t.coins, "number");
		var maxc = input("Лимит выполнений (0 = без лимита)", t.max_count, "number");
		var sort = input("Порядок (больше = выше)", t.sort, "number");
		var hint = h("div", { class: "muted", text: "Для «Подписки» бот должен быть админом канала партнёра, канал — публичный (t.me/имя). Для «Ссылки» награда даётся через 10 секунд после перехода." });
		box.appendChild(h("div", { class: "task" }, [
			h("div", { class: "t", text: t.id ? "Изменить задание" : "Новое задание" }),
			kind, title, url,
			h("div", { class: "row" }, [coins, maxc, sort]),
			h("div", { class: "row" }, [h("label", { text: "Монеты" }), h("label", { text: "Лимит" }), h("label", { text: "Порядок" })]),
			hint,
			h("div", { class: "row" }, [
				h("button", { text: "Сохранить", on: { click: function () {
					req("POST", "/api/admin/task", {
						id: t.id || 0, kind: kind.value, title: title.value, url: url.value,
						coins: Number(coins.value) || 0, max_count: Number(maxc.value) || 0, sort: Number(sort.value) || 0, active: t.active !== false,
					}).then(function () { toast("Задание сохранено"); render(); }).catch(fail);
				} } }),
				h("button", { class: "gray", text: "Отмена", on: { click: function () { box.innerHTML = ""; } } }),
			]),
		]));
		box.scrollIntoView({ behavior: "smooth", block: "center" });
	}

	function postCard(s) {
		var text = h("textarea", { placeholder: "Текст поста. Можно <b>жирный</b>, <i>курсив</i>, <a href=\"…\">ссылка</a>" });
		var photo = input("Картинка (необязательно): https://…png", "");
		var btn = input("Кнопка снизу", "🌾 Играть");
		function send(to, confirmText) {
			if (confirmText && !confirm(confirmText)) return;
			req("POST", "/api/admin/broadcast", { to: to, text: text.value, photo: photo.value, button: btn.value }).then(function (r) {
				if (to === "all") toast("Рассылка запущена: " + r.queued + " игрокам, по " + r.per_5min + " каждые 5 минут");
				else toast(to === "me" ? "Отправлено тебе в бота" : "Опубликовано в канал");
			}).catch(fail);
		}
		var bc = s.broadcast;
		body.appendChild(h("div", { class: "card" }, [
			h("h3", { text: "✉️ Пост и рассылка" }),
			text, photo, btn,
			h("div", { class: "row" }, [
				h("button", { class: "wood", text: "Прислать мне", on: { click: function () { send("me"); } } }),
				h("button", { class: "blue", text: "В канал", on: { click: function () { send("channel", "Опубликовать пост в канал игры?"); } } }),
			]),
			h("button", { class: "red", text: "Разослать всем игрокам", on: { click: function () { send("all", "Отправить этот пост ВСЕМ игрокам в бота?"); } } }),
			bc ? h("div", { class: "muted", text: "Последняя рассылка " + fmtDate(bc.created) + ": отправлено " + bc.sent + ", не дошло " + bc.failed + (bc.done ? " · завершена" : " · идёт") }) : null,
		]));
	}

	function giftCard() {
		var who = input("id игрока или @ник", "");
		var coins = input("Монеты", "", "number");
		var reason = input("Подпись подарка", "Подарок от фермы");
		body.appendChild(h("div", { class: "card" }, [
			h("h3", { text: "🎁 Подарить монеты" }),
			who, coins, reason,
			h("button", { text: "Отправить подарок", on: { click: function () {
				req("POST", "/api/admin/gift", { who: who.value, coins: Number(coins.value) || 0, reason: reason.value }).then(function (r) {
					toast("Подарок отправлен: " + r.player.name + ". Придёт при следующем входе в игру");
				}).catch(fail);
			} } }),
		]));
	}

	function playerCard() {
		var who = input("id игрока или @ник", "");
		var out = h("div", { class: "muted" });
		body.appendChild(h("div", { class: "card" }, [
			h("h3", { text: "🔎 Найти игрока" }),
			who, h("button", { class: "blue", text: "Найти", on: { click: function () {
				req("POST", "/api/admin/player", { who: who.value }).then(function (r) {
					var p = r.player;
					out.textContent = p.name + (p.username ? " @" + p.username : "") + " · id " + p.id + " · уровень " + p.level +
						" · друзей привёл " + p.refs + " · звёзд " + p.stars + " · с " + fmtDate(p.created) + " · был " + fmtDate(p.last_seen) +
						(p.blocked ? " · бот не может писать" : "");
				}).catch(fail);
			} } }), out,
		]));
	}

	function close() {
		if (root) root.remove();
		root = null;
	}

	window.PFAdmin = {
		open: function (api, auth) {
			API = api; AUTH = auth;
			close();
			if (!document.getElementById("pfa-css")) document.head.appendChild(h("style", { id: "pfa-css", text: CSS }));
			root = h("div", { id: "pfa" });
			// клавиши и касания не уходят в игру под панелью
			["keydown", "keyup", "keypress", "wheel", "touchstart", "touchmove", "mousedown", "pointerdown", "pointerup", "mouseup"].forEach(function (ev) {
				root.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
			});
			body = h("div");
			root.appendChild(h("div", { class: "wrap" }, [
				h("div", { class: "top" }, [
					h("b", { text: "🛠 Админ-панель" }),
					h("button", { class: "wood", text: "Обновить", on: { click: render } }),
					h("button", { class: "red", text: "✕", on: { click: close } }),
				]),
				body,
			]));
			document.body.appendChild(root);
			render();
		},
	};
})();
