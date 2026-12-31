import file from '../content/availability.json';
import { menuFrom } from '../shared/availability';

/** What customers can pick right now. */
export const menu = menuFrom(file);
