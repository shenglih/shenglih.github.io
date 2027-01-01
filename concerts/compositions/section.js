// The archive builder owns everything up to the footer, including #front.
(() => {
  const nav = document.querySelector('nav[aria-label="Journal views"]');
  const front = document.querySelector('#front');
  if (!front || !nav || document.querySelector('#my-music')) return;
  const link = document.createElement('a');
  link.textContent = 'Compositions';
  link.href = 'compositions/';
  nav.insertBefore(link, document.getElementById('reviewLink'));
  front.insertAdjacentHTML('beforeend', `
    <section id="my-music" aria-labelledby="music-heading">
      <h2 id="music-heading"><a href="compositions/">My Own <i>Compositions</i> ↗</a></h2>
      <ol>
        <li><a href="compositions/#fantasia"><span>01</span>Fantasia on a Theme from <i>Eugene Onegin</i> by Tchaikovsky<small>Chamber orchestra</small></a></li>
        <li><a href="compositions/#light-and-stone"><span>02</span>Light and Stone<small>Lyric soprano and piano</small></a></li>
        <li><a href="compositions/#saudades"><span>03</span>Saudades de Soochow<small>Trio for accordion, piano, percussion, and guitar</small></a></li>
      </ol>
    </section>`);
})();
