import { EditorView, WidgetType } from "@codemirror/view";
import { ScryfallCard, getScryfallCard } from "./scryfall";
import { LinkSite, MTGCardLinksSettings } from "./settings";

export const linkSites: Record<LinkSite, (cache: ScryfallCard) => string> = {
	scryfall: (cache) => cache.scryfall_uri,
	gatherer: (cache) => cache.related_uris.gatherer,
	edhrec: (cache) => cache.related_uris.edhrec,
	tcgplayer: (cache) => cache.purchase_uris.tcgplayer,
	cardhoarder: (cache) => cache.purchase_uris.cardhoarder,
	cardmarket: (cache) => cache.purchase_uris.cardmarket,
};

type PositionedHTMLElement = {
	element: HTMLElement;
	x: number;
	y: number;
};

export function createCardImg(id: string, width: number) {
	const img = document.createElement("img");
	img.className = "scryfall_card scryfall_hover";
	img.width = width;
	img.id = id;
	img.style.opacity = "0";
	img.toggleVisibility(false);
	return img;
}

export function createHover(id: string, width: number, height: number, showPrices: boolean) {
	let cardPrice: PositionedHTMLElement | undefined;

	const cardFront = {
		element: createCardImg(`${id}-front`, width),
		x: 10,
		y: 40,
	};
	const cardBack = {
		element: createCardImg(`${id}-back`, width),
		x: 10 + width,
		y: 40,
	};

	if (showPrices) {
		const element = document.createElement("span");
		element.id = `${id}-prices`
		element.className = "scryfall_price scryfall_hover";
		element.style.opacity = "0";
		element.toggleVisibility(false);
		cardPrice = { element, x: 10, y: 40 + height };
	}

	return {
		cardPrice,
		cardFront,
		cardBack,
	};
}

export function createPriceTripletString(
	symbol: string,
	settings: MTGCardLinksSettings,
	priceNormal?: string,
	priceFoil?: string,
	priceEtched?: string
) {
	if (!priceNormal && !priceFoil && !priceEtched) {
		return "";
	}

	const triplet: string[] = [];

	if (priceNormal) {
		triplet.push(`${symbol}${priceNormal}`);
	}

	if (priceFoil) {
		triplet.push(`${symbol}${priceFoil}${settings.foilPostfix}`);
	}

	if (priceEtched) {
		triplet.push(`${symbol}${priceEtched}${settings.foilEtchedPostfix}`);
	}

	return triplet.join(settings.priceSeparator);
}

export function createPriceString(
	prices: ScryfallCard["prices"],
	settings: MTGCardLinksSettings
) {
	if (!prices) {
		return "(no prices found)";
	}

	const priceStrings: string[] = [];

	if (settings.showPricesUsd) {
		priceStrings.push(
			createPriceTripletString(
				"$",
				settings,
				prices.usd,
				prices.usd_foil,
				prices.usd_etched
			)
		);
	}

	if (settings.showPricesEur) {
		priceStrings.push(
			createPriceTripletString(
				"€",
				settings,
				prices.eur,
				prices.eur_foil,
				prices.eur_etched
			)
		);
	}

	if (settings.showPricesTix && prices.tix) {
		priceStrings.push(`${prices.tix} TIX`);
	}

	return priceStrings.filter((s) => s != "").join(settings.currencySeparator);
}

function parseManaSymbols(manaCost: string): string {
	if (!manaCost) return "";

	const svgBase = 'https://svgs.scryfall.io/card-symbols/';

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

function getSimplifiedType(typeLine: string): string {
	if (!typeLine) return "";

	const lowerType = typeLine.toLowerCase();
	const isLegendary = lowerType.includes("legendary");
	const prefix = isLegendary ? "Legendary " : "";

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

export class CardWidget extends WidgetType {
	constructor(
		public id: string,
		public name: string,
		public settings: MTGCardLinksSettings
	) {
		super();
	}

	toDOM(view: EditorView): HTMLElement {
		let width = 448 * this.settings.imageSize;
		let height = (448 * (3.5 / 2.5)) * this.settings.imageSize;
		const { cardFront, cardBack, cardPrice } = createHover(
			this.id,
			width,
			height,
			this.settings.showPrices
		);

		const span = document.createElement("span");
		span.className = "mtg-card-inline";

		getScryfallCard(this.name).then((card) => {
			if (card == null) {
				return;
			}

			// Add mana cost inline
			const manaCost = card.mana_cost || card.card_faces?.[0]?.mana_cost || "";
			if (manaCost) {
				const costSpan = document.createElement("span");
				costSpan.className = "mtg-deck-cost";
				costSpan.innerHTML = parseManaSymbols(manaCost);
				span.appendChild(costSpan);
			}

			// Add card type inline
			const typeLine = card.type_line || card.card_faces?.[0]?.type_line || "";
			const simplifiedType = getSimplifiedType(typeLine);
			if (simplifiedType) {
				const typeSpan = document.createElement("span");
				typeSpan.className = "mtg-deck-type";
				typeSpan.textContent = simplifiedType;
				span.appendChild(typeSpan);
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

			if (this.settings.showPrices && card.prices) {
				const priceText = createPriceString(
					card.prices,
					this.settings,
				);

				if (cardPrice) {
					if (priceText) {
						cardPrice.element.innerText = priceText;
					} else {
						cardPrice.element.style.display = "none";
					}
				}
			}

			const onMouseMove = (e: MouseEvent) => {
				width = (448 * this.settings.imageSize) / widthDivider;
				height = (448 * (3.5 / 2.5) * this.settings.imageSize) / widthDivider;

				const rect = view.dom.getBoundingClientRect();

				const elements = [cardFront, cardBack, cardPrice].filter(
					(x) => !!x
				) as PositionedHTMLElement[];

				for (const { element, x, y } of elements) {
					element.style.left = e.clientX - rect.left + x + "px";
					element.style.top = e.clientY - rect.top + y + "px";

					if (element.style.opacity != "100%") {
						element.style.opacity = "100%";
					}
				}

				const element = document.getElementById(`${this.id}-a`);
				if (element) {
					element.onmousedown = () => {
						const url =
							linkSites[this.settings.linkSite](card) ??
							card.scryfall_uri;

						const a = document.createElement("a");
						a.href = url;
						a.click();
					};
				}
			};

			view.dom.addEventListener("mousemove", onMouseMove);
			this.destroy = () =>
				view.dom.removeEventListener("mousemove", onMouseMove);
		});

		// Append hover elements to the span
		span.appendChild(cardFront.element);
		span.appendChild(cardBack.element);
		if (cardPrice) {
			span.appendChild(cardPrice.element);
		}

		return span;
	}
}
