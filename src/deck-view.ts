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

	const cardText = lines.join('\n');
	// Updated regex to capture optional custom tag: [CardName]=tag
	const cardNameRegex = /\[([^\]]+)\](?:=([a-zA-Z0-9_-]+))?/g;
	const matches = [...cardText.matchAll(cardNameRegex)];

	if (matches.length === 0) {
		el.createEl("p", { text: "No cards found. Use [Card Name] format." });
		return;
	}

	// Fetch all cards
	const cardDataList: CardData[] = [];

	for (const match of matches) {
		const cardName = match[1];
		const customTag = match[2]; // Capture custom tag like "commander"
		const card = await getScryfallCard(cardName.toLowerCase());

		if (!card) {
			el.createDiv({
				cls: "mtg-deck-row mtg-deck-row-error",
				text: `Card not found: ${cardName}`
			});
			continue;
		}

		// Get card data (handle double-faced cards)
		const manaCost = card.mana_cost || card.card_faces?.[0]?.mana_cost || "";
		const typeLine = card.type_line || card.card_faces?.[0]?.type_line || "";
		const cardType = getCardType(typeLine);

		// Oracle tags - Tagger API is not publicly available (returns 404)
		// TODO: Find alternative API for card tags
		const oracleTags: string[] = [];

		cardDataList.push({
			name: cardName,
			card,
			manaCost,
			typeLine,
			cardType,
			oracleTags,
			customTag
		});
	}

	// Separate commander cards from regular cards
	const commanderCards = cardDataList.filter(c => c.customTag === 'commander');
	const regularCards = cardDataList.filter(c => c.customTag !== 'commander');

	// Sort regular cards if requested
	if (sortBy === 'type') {
		const typeOrder = ['Planeswalker', 'Creature', 'Sorcery', 'Instant', 'Artifact', 'Enchantment', 'Battle', 'Land', 'Other'];
		regularCards.sort((a, b) => {
			const aIndex = typeOrder.indexOf(a.cardType);
			const bIndex = typeOrder.indexOf(b.cardType);
			return aIndex - bIndex;
		});
	} else if (sortBy === 'tag') {
		// Sort by grouping cards with same tags together
		regularCards.sort((a, b) => {
			// Group by primary tag (first tag)
			const aTag = a.oracleTags[0] || 'zzz-no-tag';
			const bTag = b.oracleTags[0] || 'zzz-no-tag';
			return aTag.localeCompare(bTag);
		});
	}

	// Combine: commanders first, then regular cards
	const sortedCardList = [...commanderCards, ...regularCards];

	// Calculate card counts per type for headers
	const typeCounts = new Map<string, number>();
	if (sortBy === 'type') {
		// Count commanders separately
		if (commanderCards.length > 0) {
			typeCounts.set('Commander', commanderCards.length);
		}
		// Count regular cards by type
		for (const cardData of regularCards) {
			typeCounts.set(cardData.cardType, (typeCounts.get(cardData.cardType) || 0) + 1);
		}
	}

	// Create container
	const container = el.createDiv({ cls: "mtg-deck-view" });

	// Render cards with numbering
	let currentType = '';
	let currentTag = '';
	let cardNumber = 0;

	for (const { name, card, manaCost, typeLine, cardType, oracleTags, customTag } of sortedCardList) {
		// Add type header if sorting by type
		if (sortBy === 'type') {
			const headerType = customTag === 'commander' ? 'Commander' : cardType;
			if (headerType !== currentType) {
				currentType = headerType;
				const count = typeCounts.get(headerType) || 0;
				// Commander header doesn't show count (always 1)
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

		// Create row
		const row = container.createDiv({ cls: "mtg-deck-row" });
		const id = nanoid();

		// Card number (00-99) with period like Obsidian lists
		const numberStr = cardNumber.toString().padStart(2, '0');
		row.createEl("span", {
			cls: "mtg-deck-number",
			text: `${numberStr}.`
		});

		// Card name (clickable/hoverable)
		const nameEl = row.createEl("a", {
			cls: "mtg-deck-name",
			text: card.name,
			attr: {
				id: `${id}-a`,
				href: "#"
			}
		});

		cardNumber++;

		// Setup hover functionality
		const width = 448 * settings.imageSize;
		const height = (448 * (3.5 / 2.5)) * settings.imageSize;
		const { cardFront, cardBack, cardPrice } = createHover(
			id,
			width,
			height,
			settings.showPrices
		);

		// Add hover elements to document
		document.body.appendChild(cardFront.element);
		document.body.appendChild(cardBack.element);
		if (cardPrice) {
			document.body.appendChild(cardPrice.element);
		}

		// Load card images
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

		// Setup mouse events for hover
		const onMouseMove = (e: MouseEvent) => {
			const finalWidth = (448 * settings.imageSize) / widthDivider;
			const finalHeight = (448 * (3.5 / 2.5) * settings.imageSize) / widthDivider;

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

		// Click to open Scryfall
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

		// Oracle tags - always show all tags
		if (oracleTags.length > 0) {
			const tagText = oracleTags.map(t => `[${t}]`).join(' ');
			row.createEl("span", {
				cls: "mtg-deck-tag",
				text: tagText
			});
		}
	}
}
