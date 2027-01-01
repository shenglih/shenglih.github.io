'use strict'

// Record the highest documented Michelin stars for the restaurant in this city.
// A missing entry means unverified. Green Stars and Bib Gourmands are separate awards.
const diningRatings = (() => {
  const ratings = new Map()
  function record(source, restaurants) {
    for (const [name, city, stars, note] of restaurants) {
      ratings.set(name + '|' + city, { stars, source, note })
    }
  }
  record('https://guide.michelin.com/en/article/michelin-guide-ceremony/michelin-guide-italy-2027-stars', [
    ["Le Calandre", "Rubano", 3],
    ["Piazza Duomo", "Alba", 3]
  ])
  record('https://guide.michelin.com/us/en/article/michelin-guide-ceremony/michelin-stars-news-uk-ireland-2026', [
    ["The Fat Duck", "Bray", 3]
  ])
  record('https://guide.michelin.com/en/article/michelin-guide-ceremony/michelin-starred-restaurant-in-northeast-cities-2026', [
    ["Per Se", "New York", 3],
    ["Eleven Madison Park", "New York", 3],
    ["Aska", "Brooklyn", 2],
    ["Aquavit", "New York", 2],
    ["Atomix", "New York", 2],
    ["Gramercy Tavern", "New York", 1],
    ["Dirt Candy", "New York", 1],
    ["Yingtao", "New York", 1],
    ["Mari", "New York", 1],
    ["Estela", "New York", 1]
  ])
  record('https://guide.michelin.com/en/article/news-and-views/ultraviolet-by-paul-pairet-gets-3-stars-in-the-michelin-guide-shanghai-2018', [
    ["Ultraviolet by Paul Pairet", "Shanghai", 3]
  ])
  record('https://guide.michelin.com/fi/en/article/michelin-guide-ceremony/full-list-of-michelin-star-restaurants-in-the-nordic-countries', [
    ["Geranium", "Copenhagen", 3],
    ["Alchemist", "Copenhagen", 2]
  ])
  record('https://en.visiterlyon.com/taste-the-finest/chefs/bocuse-and-lyon', [
    ["Paul Bocuse", "Collonges-au-Mont-d’Or", 3]
  ])
  record('https://guide.michelin.com/en/article/news-and-views/the-culinary-scene-of-spain-and-portugal-shines-bright-with-two-new-three-michelin-star-restaurants', [
    ["Cocina Hermanos Torres", "Barcelona", 3]
  ])
  record('https://guide.michelin.com/en/article/michelin-guide-ceremony/steirereck-in-vienna-is-austria-s-new-3-michelin-star-restaurant', [
    ["Steirereck im Stadtpark", "Vienna", 3]
  ])
  record('https://guide.michelin.com/sg/en/article/news-and-views/michelin-guide-san-francisco-2019-results', [
    ["Saison", "San Francisco", 3],
    ["Sushi Yoshizumi", "San Mateo", 1]
  ])
  record('https://www.prnewswire.com/news-releases/michelin-guide-new-york-city-2011-celebrates-the-complete-new-york-dining-experience-104409938.html', [
    ["Kajitsu", "New York", 2]
  ])
  record('https://guide.michelin.com/us/en/article/michelin-guide-ceremony/guide-michelin-california', [
    ["Lazy Bear", "San Francisco", 2],
    ["Acquerello", "San Francisco", 2],
    ["Sons & Daughters", "San Francisco", 2],
    ["Kiln", "San Francisco", 2],
    ["State Bird Provisions", "San Francisco", 1],
    ["Bell’s", "Los Alamos", 1],
    ["Angler", "San Francisco", 1]
  ])
  record('https://www.travelweekly.com/North-America-Travel/Michelin-reveals-2009-restaurant-hotel-selections-for-Vegas', [
    ["Restaurant Guy Savoy", "Las Vegas", 2]
  ])
  record('https://guide.michelin.com/en/hu/restaurants/2-stars-michelin', [
    ["Stand", "Budapest", 2]
  ])
  record('https://guide.michelin.com/en/article/michelin-guide-ceremony/bozar-restaurant-awarded-two-stars-in-the-michelin-guide-belgium-and-luxembourg-2023', [
    ["Bozar Restaurant", "Brussels", 2]
  ])
  record('https://guide.michelin.com/us/en/article/michelin-guide-ceremony/michelin-guide-california-stars', [
    ["Osito", "San Francisco", 1]
  ])
  record('https://sture1912.com/history/', [
    ["Brasserie Sture", "Malmö", 1, "as Sture"]
  ])
  record('https://guide.michelin.com/gr/en/article/michelin-guide-ceremony/michelin-guide-athens-2024-is-out', [
    ["Soil", "Athens", 1]
  ])
  record('https://www.sapiorestaurant.it/', [
    ["Sapio", "Catania", 1]
  ])
  record('https://guide.michelin.com/gb/en/greater-london/london/restaurant/frog-by-adam-handling', [
    ["Frog by Adam Handling", "London", 1]
  ])
  record('https://omakaseje.com/ja/restaurants/jj392373', [
    ["Kiyama 木山", "Kyoto", 1]
  ])
  record('https://100maneiras.com/100-conquista-estrela-michelin/', [
    ["100 Maneiras", "Lisbon", 1]
  ])
  return r => ratings.get(r.name + '|' + r.city)
})()

const peakStars = r => diningRatings(r)?.stars ?? 0
const byMichelin = (oldestFirst = false) => (a, b) =>
  peakStars(b) - peakStars(a) || (oldestFirst ? 1 : -1) * a.date.localeCompare(b.date)

function starMark(r, link = false) {
  const rating = diningRatings(r)
  if (!rating) return ''
  const { stars, source, note } = rating
  const label = 'Highest Michelin rating' + (note ? ' ' + note : '')
  const description = label + ', ' + stars + (stars === 1 ? ' star' : ' stars')
  const icon = '<i class="peak" role="img" aria-label="' + description + '" title="' + description + '">' + '★'.repeat(stars) + '</i>'
  if (!link) return ' ' + icon
  return '<a class="rating" href="' + source + '" rel="noreferrer" aria-label="' + description + ', source">' + icon + ' ' + label + ' ↗</a>'
}
