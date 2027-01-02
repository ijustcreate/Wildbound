import {playerHunterPets} from './hunter-pets.mjs';
import {stationOwlFor} from './station-owls.mjs';

export const expeditionCompanionsFor=(g,owner)=>[...playerHunterPets(owner),stationOwlFor(g,owner)].filter(Boolean);
export const isFlyingOwl=pet=>Boolean(pet.owlVariant)||pet.kind==='snowy_owl';
