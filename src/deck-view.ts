import { getScryfallCard, getScryfallTags, ScryfallCard } from "./scryfall";
import { MTGCardLinksSettings } from "./settings";
import { nanoid } from "nanoid";
import { createHover, linkSites } from "./card-widget";

export function parseManaSymbols(manaCost: string): string {
	if (!manaCost) return "";

	const svgBase = 'https://svgs.scryfall.io/card-symbols/';

	// Convert mana symbols to Scryfall SVG images
	return manaCost
		.replace(/\{W\}/g, `<img src="${svgBase}W.svg" class="mana-icon" alt="W" title="White">`)
		.replace(/\{U\}/g, `<img src="${svgBase}U.svg" class="mana-icon" alt="U" title="Blue">`)
		.replace(/\{B\}/g, `<img src="${svgBase}B.svg" class="mana-icon" alt="B" title="Black">`)
		.replace(/\{R\}/g, `<img src="${svgBase}R.svg" class="mana-icon" alt="R" title="Red">`)
		.replace(/\{G\}/g, `<img src="${svgBase}G.svg" class="mana-icon" alt="G" title="Green">`)
		.replace(/\{C\}/g, `<img src="${svgBase}C.svg" class="mana-icon" alt="C" title="Colorless">`)
		.replace(/\{(\d+)\}/g, `<img src="${svgBase}$1.svg" class="mana-icon" alt="$1" title="$1">`)
		.replace(/\{X\}/g, `<img src="${svgBase}X.svg" class="mana-icon" alt="X" title="X">`)
		.replace(/\{T\}/g, `<img src="${svgBase}T.svg" class="mana-icon" alt="T" title="Tap">`)
		.replace(/\{W\/U\}/g, `<img src="${svgBase}WU.svg" class="mana-icon" alt="W/U" title="White/Blue">`)
		.replace(/\{W\/B\}/g, `<img src="${svgBase}WB.svg" class="mana-icon" alt="W/B" title="White/Black">`)
		.replace(/\{U\/B\}/g, `<img src="${svgBase}UB.svg" class="mana-icon" alt="U/B" title="Blue/Black">`)
		.replace(/\{U\/R\}/g, `<img src="${svgBase}UR.svg" class="mana-icon" alt="U/R" title="Blue/Red">`)
		.replace(/\{B\/R\}/g, `<img src="${svgBase}BR.svg" class="mana-icon" alt="B/R" title="Black/Red">`)
		.replace(/\{B\/G\}/g, `<img src="${svgBase}BG.svg" class="mana-icon" alt="B/G" title="Black/Green">`)
		.replace(/\{R\/G\}/g, `<img src="${svgBase}RG.svg" class="mana-icon" alt="R/G" title="Red/Green">`)
		.replace(/\{R\/W\}/g, `<img src="${svgBase}RW.svg" class="mana-icon" alt="R/W" title="Red/White">`)
		.replace(/\{G\/W\}/g, `<img src="${svgBase}GW.svg" class="mana-icon" alt="G/W" title="Green/White">`)
		.replace(/\{G\/U\}/g, `<img src="${svgBase}GU.svg" class="mana-icon" alt="G/U" title="Green/Blue">`)
		.replace(/\{2\/W\}/g, `<img src="${svgBase}2W.svg" class="mana-icon" alt="2/W" title="2/White">`)
		.replace(/\{2\/U\}/g, `<img src="${svgBase}2U.svg" class="mana-icon" alt="2/U" title="2/Blue">`)
		.replace(/\{2\/B\}/g, `<img src="${svgBase}2B.svg" class="mana-icon" alt="2/B" title="2/Black">`)
		.replace(/\{2\/R\}/g, `<img src="${svgBase}2R.svg" class="mana-icon" alt="2/R" title="2/Red">`)
		.replace(/\{2\/G\}/g, `<img src="${svgBase}2G.svg" class="mana-icon" alt="2/G" title="2/Green">`);
}

function getCardType(typeLine: string): string {
	if (!typeLine) return "Other";

	const lowerType = typeLine.toLowerCase();

	// Order matters - check more specific types first
	if (lowerType.includes("creature")) return "Creature";
	if (lowerType.includes("planeswalker")) return "Planeswalker";
	if (lowerType.includes("battle")) return "Battle";
	if (lowerType.includes("artifact")) return "Artifact";
	if (lowerType.includes("enchantment")) return "Enchantment";
	if (lowerType.includes("instant")) return "Instant";
	if (lowerType.includes("sorcery")) return "Sorcery";
	if (lowerType.includes("land")) return "Land";

	return "Other";
}

function getSimplifiedType(typeLine: string): string {
	if (!typeLine) return "";

	const lowerType = typeLine.toLowerCase();
	const isLegendary = lowerType.includes("legendary");
	const prefix = isLegendary ? "Legendary " : "";

	// Return the main card type with legendary prefix if applicable
	if (lowerType.includes("creature")) return `${prefix}Creature`;
	if (lowerType.includes("planeswalker")) return `${prefix}Planeswalker`;
	if (lowerType.includes("battle")) return `${prefix}Battle`;
	if (lowerType.includes("artifact")) return `${prefix}Artifact`;
	if (lowerType.includes("enchantment")) return `${prefix}Enchantment`;
	if (lowerType.includes("instant")) return `${prefix}Instant`;
	if (lowerType.includes("sorcery")) return `${prefix}Sorcery`;
	if (lowerType.includes("land")) return `${prefix}Land`;

	return "";
}

type CardData = {
	name: string;
	card: ScryfallCard;
	manaCost: string;
	typeLine: string;
	cardType: string;
	oracleTags: string[];
	customTag?: string;
	comment?: string;
	category?: string;
};

export async function renderDeckView(
	source: string,
	el: HTMLElement,
	settings: MTGCardLinksSettings
): Promise<void> {
	// Parse card names and optional sort directive
	const lines = source.trim().split('\n');
	let sortBy: 'type' | 'tag' | 'none' = 'none';
	let sortTag: string | null = null;

	// Check for sort directive in first line
	if (lines[0].startsWith('sort:')) {
		const sortLine = lines.shift()!;
		const sortValue = sortLine.substring(5).trim();

		if (sortValue === 'type') {
			sortBy = 'type';
		} else if (sortValue.startsWith('tag:')) {
			sortBy = 'tag';
			sortTag = sortValue.substring(4).trim();
		}
	}

	// Parse lines, detecting custom categories (e.g. "sideboard:", "considering:")
	const cardNameRegex = /\[([^\]]+)\](?:=([a-zA-Z0-9_-]+))?/;
	let currentCategory: string | undefined = undefined;

	// Fetch all cards
	const cardDataList: CardData[] = [];

	for (const line of lines) {
		const trimmed = line.trim();
		if (!trimmed) continue;

		// Check for category header: a single word followed by colon (e.g. "sideboard:")
		const categoryMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9_-]*):$/);
		if (categoryMatch) {
			currentCategory = categoryMatch[1].charAt(0).toUpperCase() + categoryMatch[1].slice(1).toLowerCase();
			continue;
		}

		const match = trimmed.match(cardNameRegex);
		if (!match) continue;

		const cardName = match[1];
		const customTag = match[2];

		// Extract comment: any text after the card link (and optional =tag)
		const fullMatchEnd = trimmed.indexOf(match[0]) + match[0].length;
		const afterMatch = trimmed.substring(fullMatchEnd).trim();
		const comment = afterMatch || undefined;

		const card = await getScryfallCard(cardName.toLowerCase());

		if (!card) {
			el.createDiv({
				cls: "mtg-deck-row mtg-deck-row-error",
				text: `Card not found: ${cardName}`
			});
			continue;
		}

		const manaCost = card.mana_cost || card.card_faces?.[0]?.mana_cost || "";
		const typeLine = card.type_line || card.card_faces?.[0]?.type_line || "";
		const cardType = getCardType(typeLine);
		const oracleTags: string[] = [];

		cardDataList.push({
			name: cardName,
			card,
			manaCost,
			typeLine,
			cardType,
			oracleTags,
			customTag,
			comment,
			category: currentCategory
		});
	}

	if (cardDataList.length === 0) {
		el.createEl("p", { text: "No cards found. Use [Card Name] format." });
		return;
	}

	// Separate cards: main deck (no category), commanders, and custom categories
	const mainCards = cardDataList.filter(c => !c.category);
	const commanderCards = mainCards.filter(c => c.customTag === 'commander');
	const regularCards = mainCards.filter(c => c.customTag !== 'commander');

	// Collect custom category cards (sideboard, considering, etc.)
	const categoryCards = new Map<string, CardData[]>();
	for (const cardData of cardDataList) {
		if (cardData.category) {
			if (!categoryCards.has(cardData.category)) {
				categoryCards.set(cardData.category, []);
			}
			categoryCards.get(cardData.category)!.push(cardData);
		}
	}

	// Sort regular cards if requested
	if (sortBy === 'type') {
		const typeOrder = ['Planeswalker', 'Creature', 'Sorcery', 'Instant', 'Artifact', 'Enchantment', 'Battle', 'Land', 'Other'];
		regularCards.sort((a, b) => {
			const aIndex = typeOrder.indexOf(a.cardType);
			const bIndex = typeOrder.indexOf(b.cardType);
			return aIndex - bIndex;
		});
	} else if (sortBy === 'tag') {
		regularCards.sort((a, b) => {
			const aTag = a.oracleTags[0] || 'zzz-no-tag';
			const bTag = b.oracleTags[0] || 'zzz-no-tag';
			return aTag.localeCompare(bTag);
		});
	}

	// Combine: commanders first, then regular cards
	const sortedCardList = [...commanderCards, ...regularCards];

	// Calculate card counts per type for headers (only main deck cards)
	const typeCounts = new Map<string, number>();
	if (sortBy === 'type') {
		if (commanderCards.length > 0) {
			typeCounts.set('Commander', commanderCards.length);
		}
		for (const cardData of regularCards) {
			typeCounts.set(cardData.cardType, (typeCounts.get(cardData.cardType) || 0) + 1);
		}
	}

	// Create container
	const container = el.createDiv({ cls: "mtg-deck-view" });

	// Helper to render a single card row
	const renderCardRow = (
		cardData: CardData,
		cardNumber: number | null
	) => {
		const { name, card, manaCost, typeLine, cardType, oracleTags, customTag, comment } = cardData;
		const row = container.createDiv({ cls: "mtg-deck-row" });
		const id = nanoid();

		// Card number (null = unnumbered for custom categories)
		if (cardNumber !== null) {
			const numberStr = cardNumber.toString().padStart(2, '0');
			row.createEl("span", {
				cls: "mtg-deck-number",
				text: `${numberStr}.`
			});
		}

		// Card name (clickable/hoverable)
		const nameEl = row.createEl("a", {
			cls: "mtg-deck-name",
			text: card.name,
			attr: {
				id: `${id}-a`,
				href: "#"
			}
		});

		// Setup hover functionality
		const width = 448 * settings.imageSize;
		const height = (448 * (3.5 / 2.5)) * settings.imageSize;
		const { cardFront, cardBack, cardPrice } = createHover(
			id,
			width,
			height,
			settings.showPrices
		);

		document.body.appendChild(cardFront.element);
		document.body.appendChild(cardBack.element);
		if (cardPrice) {
			document.body.appendChild(cardPrice.element);
		}

		let widthDivider = 1;
		const images = [];
		if (card.image_uris) {
			images.push(card.image_uris.normal);
		} else if (card.card_faces) {
			images.push(card.card_faces[0].image_uris.normal);
			images.push(card.card_faces[1].image_uris.normal);
			widthDivider = 2;
		}

		cardFront.element.src = images[0] ?? "";
		cardBack.element.src = images[1] ?? "";

		const onMouseMove = (e: MouseEvent) => {
			const elements: Array<{ element: HTMLElement; x: number; y: number }> = [
				{ element: cardFront.element, x: cardFront.x, y: cardFront.y },
				{ element: cardBack.element, x: cardBack.x, y: cardBack.y },
			];
			if (cardPrice) {
				elements.push({ element: cardPrice.element, x: cardPrice.x, y: cardPrice.y });
			}
			for (const { element, x, y } of elements) {
				element.style.left = e.clientX + x + "px";
				element.style.top = e.clientY + y + "px";
				if (element.style.opacity != "100%") {
					element.style.opacity = "100%";
				}
			}
		};

		nameEl.addEventListener("mouseover", () => {
			cardFront.element.toggleVisibility(true);
			cardBack.element.toggleVisibility(true);
			if (cardPrice) cardPrice.element.toggleVisibility(true);
		});

		nameEl.addEventListener("mouseout", () => {
			cardFront.element.toggleVisibility(false);
			cardBack.element.toggleVisibility(false);
			if (cardPrice) cardPrice.element.toggleVisibility(false);
		});

		nameEl.addEventListener("mousemove", onMouseMove);

		nameEl.addEventListener("click", (e) => {
			e.preventDefault();
			const url = linkSites[settings.linkSite](card) ?? card.scryfall_uri;
			window.open(url, "_blank");
		});

		// Mana cost
		const costEl = row.createEl("span", { cls: "mtg-deck-cost" });
		costEl.innerHTML = parseManaSymbols(manaCost);

		// Simplified type (only show if not sorting by type)
		if (sortBy !== 'type') {
			const simplifiedType = getSimplifiedType(typeLine);
			if (simplifiedType) {
				row.createEl("span", {
					cls: "mtg-deck-type",
					text: simplifiedType
				});
			}
		}

		// Oracle tags
		if (oracleTags.length > 0) {
			const tagText = oracleTags.map(t => `[${t}]`).join(' ');
			row.createEl("span", {
				cls: "mtg-deck-tag",
				text: tagText
			});
		}

		// Comment/notes
		if (comment) {
			row.createEl("span", {
				cls: "mtg-deck-comment",
				text: comment
			});
		}
	};

	// Render main deck cards with numbering
	let currentType = '';
	let currentTag = '';
	let cardNumber = 0;

	for (const cardData of sortedCardList) {
		const { cardType, oracleTags, customTag } = cardData;

		// Add type header if sorting by type
		if (sortBy === 'type') {
			const headerType = customTag === 'commander' ? 'Commander' : cardType;
			if (headerType !== currentType) {
				currentType = headerType;
				const count = typeCounts.get(headerType) || 0;
				const headerText = headerType === 'Commander' ? headerType : `${headerType} (${count})`;
				container.createEl("h4", {
					cls: "mtg-deck-type-header",
					text: headerText
				});
			}
		}

		// Add tag header if sorting by tag
		if (sortBy === 'tag') {
			const primaryTag = oracleTags[0] || 'No tags';
			if (primaryTag !== currentTag) {
				currentTag = primaryTag;
				container.createEl("h4", { cls: "mtg-deck-type-header", text: primaryTag });
			}
		}

		renderCardRow(cardData, cardNumber);
		cardNumber++;
	}

	// Render custom categories at the bottom (sideboard, considering, etc.)
	for (const [categoryName, cards] of categoryCards) {
		container.createEl("h4", {
			cls: "mtg-deck-type-header mtg-deck-category-header",
			text: categoryName
		});

		for (const cardData of cards) {
			renderCardRow(cardData, null);
		}
	}
}
