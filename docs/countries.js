// The 193 UN member states: code | country | capital | tier | note
// tier 1 = most widely known, 3 = least. New cards are introduced in tier order.
const RAW = {
Africa: `
DZ|Algeria|Algiers|2
AO|Angola|Luanda|2
BJ|Benin|Porto-Novo|3|The government mostly works from Cotonou, the largest city.
BW|Botswana|Gaborone|2
BF|Burkina Faso|Ouagadougou|2
BI|Burundi|Gitega|3|Replaced Bujumbura, still the largest city, in 2019.
CV|Cabo Verde|Praia|3
CM|Cameroon|Yaoundé|2|Douala is the largest city.
CF|Central African Republic|Bangui|3
TD|Chad|N'Djamena|3
KM|Comoros|Moroni|3
CG|Congo (Republic)|Brazzaville|3|It faces Kinshasa, another capital, across the Congo River.
CD|Congo (Democratic Republic)|Kinshasa|2|It faces Brazzaville, another capital, across the Congo River.
CI|Côte d'Ivoire|Yamoussoukro|3|Abidjan is the largest city and the seat of government.
DJ|Djibouti|Djibouti|2
EG|Egypt|Cairo|1
GQ|Equatorial Guinea|Ciudad de la Paz|3|Replaced Malabo by decree in January 2026. Older maps and quizzes still say Malabo.
ER|Eritrea|Asmara|3
SZ|Eswatini|Mbabane|3|The administrative capital. Lobamba is the royal and legislative capital.
ET|Ethiopia|Addis Ababa|1
GA|Gabon|Libreville|3
GM|Gambia|Banjul|3
GH|Ghana|Accra|2
GN|Guinea|Conakry|3
GW|Guinea-Bissau|Bissau|3
KE|Kenya|Nairobi|1
LS|Lesotho|Maseru|3
LR|Liberia|Monrovia|2
LY|Libya|Tripoli|2
MG|Madagascar|Antananarivo|2
MW|Malawi|Lilongwe|3
ML|Mali|Bamako|2
MR|Mauritania|Nouakchott|3
MU|Mauritius|Port Louis|3
MA|Morocco|Rabat|1|Casablanca is the largest city.
MZ|Mozambique|Maputo|2
NA|Namibia|Windhoek|2
NE|Niger|Niamey|3
NG|Nigeria|Abuja|1|Lagos is the largest city.
RW|Rwanda|Kigali|2
ST|São Tomé and Príncipe|São Tomé|3
SN|Senegal|Dakar|2
SC|Seychelles|Victoria|3
SL|Sierra Leone|Freetown|2
SO|Somalia|Mogadishu|2
ZA|South Africa|Pretoria|1|Three capitals: Pretoria (executive), Cape Town (legislative) and Bloemfontein (judicial).
SS|South Sudan|Juba|3
SD|Sudan|Khartoum|2
TZ|Tanzania|Dodoma|2|Dar es Salaam is the largest city.
TG|Togo|Lomé|3
TN|Tunisia|Tunis|2
UG|Uganda|Kampala|2
ZM|Zambia|Lusaka|2
ZW|Zimbabwe|Harare|2`,
Asia: `
AF|Afghanistan|Kabul|1
AM|Armenia|Yerevan|2
AZ|Azerbaijan|Baku|2
BH|Bahrain|Manama|2
BD|Bangladesh|Dhaka|2
BT|Bhutan|Thimphu|3
BN|Brunei|Bandar Seri Begawan|3
KH|Cambodia|Phnom Penh|2
CN|China|Beijing|1
GE|Georgia|Tbilisi|2
IN|India|New Delhi|1
ID|Indonesia|Jakarta|1|A new city, Nusantara, is being built, but Jakarta is still the legal capital.
IR|Iran|Tehran|1
IQ|Iraq|Baghdad|1
IL|Israel|Jerusalem|1|Its status is disputed. Most countries keep their embassies in or near Tel Aviv.
JP|Japan|Tokyo|1
JO|Jordan|Amman|2
KZ|Kazakhstan|Astana|2|Called Nur-Sultan from 2019 to 2022. Almaty is the largest city.
KW|Kuwait|Kuwait City|2
KG|Kyrgyzstan|Bishkek|3
LA|Laos|Vientiane|2
LB|Lebanon|Beirut|1
MY|Malaysia|Kuala Lumpur|1|The government works mainly from Putrajaya.
MV|Maldives|Malé|2
MN|Mongolia|Ulaanbaatar|2
MM|Myanmar|Naypyidaw|2|Yangon is the largest city and the former capital.
NP|Nepal|Kathmandu|1
KP|North Korea|Pyongyang|1
OM|Oman|Muscat|2
PK|Pakistan|Islamabad|1|Karachi is the largest city.
PH|Philippines|Manila|1
QA|Qatar|Doha|1
SA|Saudi Arabia|Riyadh|1
SG|Singapore|Singapore|1
KR|South Korea|Seoul|1
LK|Sri Lanka|Sri Jayawardenepura Kotte|3|Usually shortened to Kotte. It adjoins Colombo, the largest city.
SY|Syria|Damascus|1
TJ|Tajikistan|Dushanbe|3
TH|Thailand|Bangkok|1
TL|Timor-Leste|Dili|3
TR|Türkiye|Ankara|1|Istanbul is the largest city.
TM|Turkmenistan|Ashgabat|3
AE|United Arab Emirates|Abu Dhabi|1|Dubai is the largest city.
UZ|Uzbekistan|Tashkent|2
VN|Vietnam|Hanoi|1|Ho Chi Minh City is the largest city.
YE|Yemen|Sana'a|2|The internationally recognized government has operated from Aden.`,
Europe: `
AL|Albania|Tirana|2
AD|Andorra|Andorra la Vella|3
AT|Austria|Vienna|1
BY|Belarus|Minsk|2
BE|Belgium|Brussels|1
BA|Bosnia and Herzegovina|Sarajevo|2
BG|Bulgaria|Sofia|2
HR|Croatia|Zagreb|2
CY|Cyprus|Nicosia|2
CZ|Czechia|Prague|1
DK|Denmark|Copenhagen|1
EE|Estonia|Tallinn|2
FI|Finland|Helsinki|1
FR|France|Paris|1
DE|Germany|Berlin|1
GR|Greece|Athens|1
HU|Hungary|Budapest|1
IS|Iceland|Reykjavik|1
IE|Ireland|Dublin|1
IT|Italy|Rome|1
LV|Latvia|Riga|2
LI|Liechtenstein|Vaduz|3
LT|Lithuania|Vilnius|2
LU|Luxembourg|Luxembourg|2
MT|Malta|Valletta|2
MD|Moldova|Chișinău|3
MC|Monaco|Monaco|2
ME|Montenegro|Podgorica|3
NL|Netherlands|Amsterdam|1|The government sits in The Hague.
MK|North Macedonia|Skopje|3
NO|Norway|Oslo|1
PL|Poland|Warsaw|1
PT|Portugal|Lisbon|1
RO|Romania|Bucharest|1
RU|Russia|Moscow|1
SM|San Marino|San Marino|3
RS|Serbia|Belgrade|2
SK|Slovakia|Bratislava|2
SI|Slovenia|Ljubljana|2
ES|Spain|Madrid|1
SE|Sweden|Stockholm|1
CH|Switzerland|Bern|1|Zurich is the largest city.
UA|Ukraine|Kyiv|1
GB|United Kingdom|London|1`,
'North America': `
AG|Antigua and Barbuda|Saint John's|3
BS|Bahamas|Nassau|2
BB|Barbados|Bridgetown|2
BZ|Belize|Belmopan|3|Belize City is the largest city.
CA|Canada|Ottawa|1|Toronto is the largest city.
CR|Costa Rica|San José|1
CU|Cuba|Havana|1
DM|Dominica|Roseau|3
DO|Dominican Republic|Santo Domingo|2
SV|El Salvador|San Salvador|2
GD|Grenada|Saint George's|3
GT|Guatemala|Guatemala City|1
HT|Haiti|Port-au-Prince|2
HN|Honduras|Tegucigalpa|2
JM|Jamaica|Kingston|1
MX|Mexico|Mexico City|1
NI|Nicaragua|Managua|2
PA|Panama|Panama City|1
KN|Saint Kitts and Nevis|Basseterre|3
LC|Saint Lucia|Castries|3
VC|Saint Vincent and the Grenadines|Kingstown|3
TT|Trinidad and Tobago|Port of Spain|2
US|United States|Washington, D.C.|1`,
'South America': `
AR|Argentina|Buenos Aires|1
BO|Bolivia|Sucre|2|Sucre is the constitutional capital. The government sits in La Paz.
BR|Brazil|Brasília|1|São Paulo is the largest city.
CL|Chile|Santiago|1
CO|Colombia|Bogotá|1
EC|Ecuador|Quito|1
GY|Guyana|Georgetown|3
PY|Paraguay|Asunción|2
PE|Peru|Lima|1
SR|Suriname|Paramaribo|3
UY|Uruguay|Montevideo|1
VE|Venezuela|Caracas|1`,
Oceania: `
AU|Australia|Canberra|1|Sydney is the largest city.
FJ|Fiji|Suva|2
KI|Kiribati|South Tarawa|3
MH|Marshall Islands|Majuro|3
FM|Micronesia|Palikir|3
NR|Nauru|Yaren|3|Nauru has no official capital. Its government is in Yaren.
NZ|New Zealand|Wellington|1|Auckland is the largest city.
PW|Palau|Ngerulmud|3
PG|Papua New Guinea|Port Moresby|2
WS|Samoa|Apia|3
SB|Solomon Islands|Honiara|3
TO|Tonga|Nuku'alofa|3
TV|Tuvalu|Funafuti|3
VU|Vanuatu|Port Vila|3`,
};

export const REGIONS = Object.keys(RAW);
export const COUNTRIES = REGIONS.flatMap(region =>
  RAW[region].trim().split('\n').map(line => {
    const [id, country, capital, tier, note = ''] = line.split('|');
    const flag = String.fromCodePoint(...[...id].map(c => 0x1f1a5 + c.charCodeAt(0)));
    const tidy = s => s.replace(/'/g, '’');
    return { id, country: tidy(country), capital: tidy(capital), tier: +tier, note: tidy(note), region, flag };
  }));
// Flags too alike to tell apart as emoji. Never offered together as choices.
const SAME = other => `${other}’s flag looks the same here, so either answer counts.`;
export const TWINS = {
  TD: ['RO', SAME('Romania')], RO: ['TD', SAME('Chad')],
  ID: ['MC', SAME('Monaco')], MC: ['ID', SAME('Indonesia')],
  NL: ['LU', 'Luxembourg’s flag is almost the same, with a lighter blue.'],
  LU: ['NL', 'The flag of the Netherlands is almost the same, with a darker blue.'],
};
export const BY_ID = Object.fromEntries(COUNTRIES.map(c => [c.id, c]));
