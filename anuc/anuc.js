/* Data for the Anuc appreciation page. Edit this file by hand.
   photos: image files you have permission to use, placed in anuc/photos/.
     Example: { src: 'photos/1.jpg', alt: 'Anuc singing', caption: 'live!!', hat: { x: '30%', y: '-5%', w: '40%', r: -10 } }
     hat: where the Santa hat goes. x and y are the hat's top-left corner, w is its width, r is its tilt in degrees.
          All are percent of the picture. Use hat: false when no head shows.
   socials: his accounts.
   music: links to his recordings.
   guestbook: entries added by hand. Each is { name, from, msg, date }. */
window.ANUC = {
  name: 'Anuc Atittawan',
  /* his channel picture and video thumbnails, used with his OK (Dec 2026) */
  photos: [
    { src: "photos/avatar.jpg", alt: "Anuc", caption: "the man himself!!", hat: {x:'38%', y:'-5%', w:'28%', r:-4} },
    { src: "photos/6h2d8vuVEWQ.jpg", alt: "How does time take away sadness. Cover.", caption: "How does time take away sadness. Cover", link: "https://www.youtube.com/watch?v=6h2d8vuVEWQ", hat: {x:'30%', y:'3%', w:'47%', r:-8} },
    { src: "photos/H8UWBmjd76c.jpg", alt: "Coming for you. Ost, Shine on me. Cover", caption: "Coming for you. Ost, Shine on me. Cover", link: "https://www.youtube.com/watch?v=H8UWBmjd76c", hat: {x:'24%', y:'6%', w:'45%', r:-6} },
    { src: "photos/yDvl_Hu2N7A.jpg", alt: "Golden. Cover.", caption: "Golden. Cover", link: "https://www.youtube.com/watch?v=yDvl_Hu2N7A", hat: {x:'38%', y:'2%', w:'43%', r:6} },
    { src: "photos/kjCAYg-a_hM.jpg", alt: "Baka Mitai. Cover.", caption: "Baka Mitai. Cover", link: "https://www.youtube.com/watch?v=kjCAYg-a_hM", hat: {x:'30%', y:'-1%', w:'45%', r:-5} },
    { src: "photos/qK3hFVdX1bI.jpg", alt: "Put your head on my shoulder. Cover.", caption: "Put your head on my shoulder. Cover", link: "https://www.youtube.com/watch?v=qK3hFVdX1bI", hat: {x:'21%', y:'-12%', w:'51%', r:-10} },
    { src: "photos/p77xela9ZNw.jpg", alt: "The Christmas song,  Chestnuts roasting on an open fire. Cover.", caption: "The Christmas song,  Chestnuts roasting on an open fire. Cover", link: "https://www.youtube.com/watch?v=p77xela9ZNw", hat: {x:'28%', y:'1%', w:'47%', r:4} },
    { src: "photos/uPaSnP--tCs.jpg", alt: "Joy to the world. Cover.", caption: "Joy to the world. Cover", link: "https://www.youtube.com/watch?v=uPaSnP--tCs", hat: {x:'36%', y:'-2%', w:'43%', r:-6} },
    { src: "photos/DH8NtfQEmko.jpg", alt: "Jingle bells. Cover.", caption: "Jingle bells. Cover", link: "https://www.youtube.com/watch?v=DH8NtfQEmko", hat: {x:'36%', y:'-10%', w:'49%', r:8} },
    { src: "photos/HQ9CI101cgU.jpg", alt: "Santa Claus is coming to town. Cover.", caption: "Santa Claus is coming to town. Cover", link: "https://www.youtube.com/watch?v=HQ9CI101cgU", hat: {x:'30%', y:'1%', w:'45%', r:-10} },
    { src: "photos/67IvS5i3v1o.jpg", alt: "All I want for Christmas is you. Cover", caption: "All I want for Christmas is you. Cover", link: "https://www.youtube.com/watch?v=67IvS5i3v1o", hat: {x:'30%', y:'-2%', w:'49%', r:5} },
    { src: "photos/N64bwLiWlJE.jpg", alt: "Have yourself a merry little Christmas. Cover", caption: "Have yourself a merry little Christmas. Cover", link: "https://www.youtube.com/watch?v=N64bwLiWlJE", hat: {x:'32%', y:'-3%', w:'47%', r:-7} }
  ],
  socials: [
    { name: 'YouTube: @Anuc7777tawan', url: 'https://www.youtube.com/@Anuc7777tawan' },
    { name: 'TikTok: @anucatittawansofi', url: 'https://www.tiktok.com/@anucatittawansofi' },
    { name: 'Smule: @AnucAtittawan', url: 'https://www.smule.com/AnucAtittawan' }
  ],
  /* the player: [youtubeId, title]. "Most loved" and the rest of the Christmas set come from uploads.json. */
  favorites: [["pBHnaWRIE6E", "Have Yourself a Merry Little Christmas"], ["tlxSPW3cnRE", "A Cruel Angel's Thesis (Japanese and English)"], ["sClc_OImYE0", "Hallelujah"], ["3Hizr32jtZM", "Country Roads, Take Me Home"], ["TbK2PnqPzz0", "The Prayer"], ["LX1t585yKCI", "Within You Will Remain"], ["ps17pnKaMus", "My Way"], ["zwy7aSRY6gY", "หลับตา (acoustic)"], ["vKnR1SsF1ts", "Because You Loved Me"]],
  /* christmasPlaylist: a YouTube playlist id (PL...). When set, the Christmas button plays that playlist. */
  christmasPlaylist: 'PLq-VhRlVXyDQmDTT038ozMGaC8Nqmjh8g',
  christmas: [["pBHnaWRIE6E", "Have Yourself a Merry Little Christmas"], ["1u9lFCwBWdM", "White Christmas"], ["vLJERILmd8w", "The Christmas Song (Chestnuts Roasting on an Open Fire)"], ["hSb-QhBEss8", "Santa Claus Is Coming to Town"], ["MTOf1w9pNQE", "All I Want for Christmas Is You"], ["CDY1UciGJ7g", "My Grown Up Christmas List"], ["PHY5Gq0HcVM", "White Christmas (again!!)"], ["q1T-HymHeKw", "Good morning, the morning after Christmas night"], ["lqUaf2ZDxGE", "The Anuc Christmas Album (a fan compilation)"]],
  music: [
    { title: 'Creep (cover)', link: 'https://www.youtube.com/watch?v=XG_67nw5W-A', note: '' },
    { title: 'Komm, süsser Tod (cover)', link: 'https://www.youtube.com/watch?v=oMLgkL8-tVs', note: '' },
    { title: 'Country Roads (cover)', link: 'https://www.youtube.com/watch?v=3Hizr32jtZM', note: '' },
    { title: 'Anuc\u2019s Marry Chrismats (30 Christmas songs)', link: 'https://www.youtube.com/playlist?list=PLq-VhRlVXyDQmDTT038ozMGaC8Nqmjh8g', note: '' }
  ],
  guestbook: [
    { name: '~*~ starlight88 ~*~', from: 'the back row', msg: 'omg his Creep cover gave me goosebumps!! i came for the Christmas songs and stayed for everything else. 10/10 would listen again!!', date: 'Dec 2026' },
    { name: 'Moonbeam', from: 'my bedroom', msg: 'Country Roads on repeat all week. thank you for making this page, now i can find everything in one place :)', date: 'Dec 2026' },
    { name: 'xX_kitty_Xx', from: 'somewhere cold', msg: 'Santa hats!! best page on the whole internet. the snow made me smile. keep singing!!', date: 'Dec 2026' }
  ]
};
