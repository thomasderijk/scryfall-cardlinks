import moize from "moize";
import { requestUrl } from "obsidian";

export type ScryfallCard = {
	name: string;
	oracle_id: string;
	mana_cost?: string;
	oracle_text?: string;
	type_line?: string;
	oracle_tags?: string[];
	scryfall_uri: string;
	related_uris: {
		edhrec: string;
		gatherer: string;
	};
	purchase_uris: {
		tcgplayer: string;
		cardhoarder: string;
		cardmarket: string;
	};
	prices: {
		usd?: string;
		usd_foil?: string;
		usd_etched?: string;
		eur?: string;
		eur_foil?: string;
		eur_etched?: string;
		tix: string;
	}
	image_uris?: {
		normal: string;
	};
	card_faces?: {
		image_uris: {
			normal: string;
		};
		mana_cost?: string;
		oracle_text?: string;
		type_line?: string;
	}[];
};

const scryfallApiBase = 'https://api.scryfall.com';
const scryfallApiUris: {[key: string]: string} = {
	singleCard: `${scryfallApiBase}/cards`,
	cardsNamed: `${scryfallApiBase}/cards/named`,
};

type TaggerData = {
	taggings: Array<{
		tag_type: string;
		name: string;
		votes_up: number;
		votes_down: number;
	}>;
};

export const getScryfallTags = moize.promise(
	async (oracleId: string): Promise<string[]> => {
		try {
			const url = `https://tagger.scryfall.com/card/${oracleId}`;
			const response = await requestUrl(url);

			if (response.status === 200) {
				const data: TaggerData = response.json;
				// Filter for oracle tags only (functional tags)
				// Sort by net votes (up - down) and return top 3
				return data.taggings
					.filter(t => t.tag_type === 'ORACLE')
					.sort((a, b) => {
						const aScore = a.votes_up - a.votes_down;
						const bScore = b.votes_up - b.votes_down;
						return bScore - aScore;
					})
					.slice(0, 3)  // Top 3 tags
					.map(t => t.name);
			}
		} catch (e) {
			// Tags are optional, fail silently
			console.log('Tagger API error for oracle_id', oracleId, ':', e);
		}
		return [];
	},
	{
		maxSize: 2000,
	}
);

export const getScryfallCard = moize.promise(
	async (name: string): Promise<ScryfallCard | null> => {
		const nameSplit = name.split(/\|/);
		const hasSet = nameSplit.length > 1;
		const hasCollectorNumber = nameSplit.length > 2;

		const cardName = nameSplit[0];
		const cardSet = hasSet ? nameSplit[1] : '';
		const cardNumber = hasCollectorNumber ? nameSplit[2] : '';

		let url = '';

		if (hasCollectorNumber) {
			const encodedSet = encodeURIComponent(cardSet);
			const encodedNumber = encodeURIComponent(cardNumber);
			url = `${scryfallApiUris.singleCard}/${encodedSet}/${encodedNumber}`;
		} else {
			const query = new URLSearchParams();

			query.append('fuzzy', cardName);

			if (hasSet) {
				query.append('set', cardSet);
			}

			url = `${scryfallApiUris.cardsNamed}?${query}`;
		}

		const response = await requestUrl(url);
		
		if (response.status == 200) {
			return response.json;
		} else {
			return null;
		}
	},
	{
		maxSize: 2000, // Average response size is 5kb unzipped
	}
);
