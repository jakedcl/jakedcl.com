/**
 * The Studio Hub's “Move my text into My info” button, from the command line:
 *
 *   npx sanity exec scripts/migrate-my-info.ts --with-user-token
 */
import {getCliClient} from 'sanity/cli'

import {copyToMyInfo} from '../src/sanity/lib/copyToMyInfo'

const copied = await copyToMyInfo(getCliClient({apiVersion: '2024-01-01'}))
console.log(copied ? 'Copied into My info and Menu names.' : 'My info already exists. Nothing copied.')
