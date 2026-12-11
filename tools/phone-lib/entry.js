import { AsYouType, parsePhoneNumberFromString, getCountries, getCountryCallingCode, getExampleNumber } from 'libphonenumber-js/min';
import examples from 'libphonenumber-js/mobile/examples';
window.TMPhoneLib = { AsYouType, parse: parsePhoneNumberFromString, getCountries, getCountryCallingCode, example: c => getExampleNumber(c, examples) };
