/* Hand-picked videos, checked on 2026-12-25:
   - publisher confirmed as the official channel (YouTube handle shown in comments)
   - video exists and allows embedding (YouTube oEmbed returned 200 with this title + channel)
   Publishers used: LTA (@britishtennislta), USTA / Net Generation (@usta), Tennis Australia (@TennisAustralia),
   Tennis Ireland (@Tennis_Ireland), Education Scotland – Judy Murray's Tennis at Home (@educationscotland),
   The Tennis Mentor – Ashley Neaves, LTA coach tutor, British Coach of the Year 2017 (@TheTennisMentor),
   Patrick Mouratoglou (@patrickmouratoglou_official), RSPA – formerly USPTA (@RSPAHQ),
   Meike Babel – former WTA #27 (@MeikeBabelTennis), Cosmic Kids Yoga (@CosmicKidsYoga), GoNoodle (@GoNoodle).
   Rejected: channels whose owner could not be confirmed, clips that can't be embedded, long adult lessons. */

const V = {
  // LTA "Tennis at home" (ages 4–7)
  ltaFloor:   { id: 'JJptzgssn-o', title: 'Tennis at home – Floor Tennis (4-7 years old)', channel: 'LTA (British tennis federation)', note: '0:43' },
  ltaHigh5:   { id: 'EkTXkod5EVQ', title: 'Tennis at home – High 5 Rallies (4-7 years old)', channel: 'LTA (British tennis federation)', note: '0:44' },
  ltaHandBall:{ id: '0QE_3YiC69M', title: 'Tennis at home – Hand Ball Rally (4-7 years old)', channel: 'LTA (British tennis federation)', note: '0:35' },
  ltaSwitch:  { id: 'iL-tMj_pJ7g', title: 'Tennis at home – Switch Catch (4-7 years old)', channel: 'LTA (British tennis federation)', note: '0:34' },
  ltaPirate:  { id: 'nry2kGIGLZE', title: 'Tennis at home – Pirate Catch (4-7 years old)', channel: 'LTA (British tennis federation)', note: '0:42' },
  ltaTrapTap: { id: 'TNCm79rxRMs', title: 'Tennis at home – Trap & Tap (4-7 years old)', channel: 'LTA (British tennis federation)', note: '0:36' },
  // USTA
  ustaWall:   { id: 'X-iiHfNMPO0', title: 'Net Generation: Wall Rally', channel: 'USTA (US tennis federation)', note: '0:55' },
  ustaJacks:  { id: 'qsQEboNO5xM', title: 'Youth Tennis – Ages 5 & 6: Jacks', channel: 'USTA (US tennis federation)', note: '1:07' },
  ustaBungee: { id: 'whYqSW0gRFk', title: 'Youth Tennis – Ages 5 & 6: Bungee Jump', channel: 'USTA (US tennis federation)', note: '0:38' },
  ustaWarmup: { id: 'JNzTxwLG-RA', title: 'Youth Tennis – Ages 7 & 8: Dynamic Warm Up', channel: 'USTA (US tennis federation)', note: '3:49' },
  ustaFrog:   { id: 'DInRqABB4S0', title: 'Youth Tennis – Ages 5 & 6: Frog Hop', channel: 'USTA (US tennis federation)', note: '0:25' },
  ustaFlamingo:{ id: 'bxLgEcGbwBw', title: 'Youth Tennis – Ages 5 & 6: Flamingo', channel: 'USTA (US tennis federation)', note: '1:01' },
  ustaSide:   { id: 'zKL5sCRFLyY', title: 'Youth Athletic Development – Side Steps', channel: 'USTA (US tennis federation)', note: '1:37' },
  ustaReact:  { id: 'VTllA_GH-z4', title: 'Youth Athletic Development – Reaction Catch', channel: 'USTA (US tennis federation)', note: '2:35' },
  // Tennis Australia Hot Shots (red/orange/green ball programme)
  taForehand: { id: '04DgPz6Wp8U', title: 'Hot Shots Tips: hit the perfect forehand', channel: 'Tennis Australia', note: '0:39' },
  taServe:    { id: 'QQI4Hf2ke-Q', title: 'Hot Shots Tips: Serve Star', channel: 'Tennis Australia', note: '0:39' },
  taVolley:   { id: 'TVXtCnoHLdA', title: 'Hot Shots Tips: Very Good Volleys', channel: 'Tennis Australia', note: '0:36' },
  // Education Scotland – Judy Murray's Tennis at Home
  esBalloons: { id: 'cSEgdfl8Bxk', title: 'Tennis at Home – Balloons', channel: 'Education Scotland (Judy Murray)', note: '8:37' },
  esRacket:   { id: 'UOo8t5X97GU', title: 'Tennis at Home – Racket Tricks', channel: 'Education Scotland (Judy Murray)', note: '9:07' },
  // Coaches
  tmForehand: { id: '9y2Izd0AJ2A', title: 'How To Teach Kids Tennis – The Forehand', channel: 'The Tennis Mentor (coach Ashley Neaves)', note: '4:47 · for grown-ups' },
  tmBackhand: { id: 'bTz98igusEk', title: 'How To Teach Kids Tennis – The Backhand', channel: 'The Tennis Mentor (coach Ashley Neaves)', note: '4:14 · for grown-ups' },
  tmServe:    { id: 'hXLeq30tGAc', title: 'How To Teach Kids Tennis – The Serve', channel: 'The Tennis Mentor (coach Ashley Neaves)', note: '5:58 · for grown-ups' },
  pmKids:     { id: 'vr8YUVB7fPQ', title: 'Perfect Tennis for Kids: Forehand, Backhand and Serve', channel: 'Patrick Mouratoglou', note: '9:02' },
  pmRally:    { id: 'tm787LGYEk0', title: 'Teaching tennis to kids? Let them rally!', channel: 'Patrick Mouratoglou', note: '0:54 · for grown-ups' },
  rspaSplit:  { id: 'NvbXvQQx2rE', title: 'Quick Tip – The Split Step', channel: 'RSPA (tennis coach association)', note: '1:34 · for grown-ups' },
  mbSplit:    { id: 'UtARjzWH5PQ', title: 'Why, When and How To Split-Step + Drills', channel: 'Meike Babel (former WTA #27)', note: '4:25 · for grown-ups' },
  // Cool-down
  ckStretch:  { id: 'dnwHDN6Dw7Q', title: 'Sit and Stretch – Brain Breaks for Kids', channel: 'Cosmic Kids Yoga', note: '6:17' },
  ckCalm:     { id: 'QeVh3NVfa0k', title: '5 Calming Yoga Poses For Kids', channel: 'Cosmic Kids Yoga', note: '7:35' },
  gnBear:     { id: 'wgghPYRoMqE', title: 'How to Bear Breathe – Meditation for Kids', channel: 'GoNoodle', note: '2:05' },
};

/* drill id -> videos (best first). Drills not listed simply show the animation. */
const VIDEOS = {
  w_animals:  [V.ustaFrog, V.ustaFlamingo],
  w_jacks:    [V.ustaWarmup],
  w_simon:    [V.ustaFlamingo, V.rspaSplit],
  w_shadow:   [V.taForehand, V.pmKids],
  f_shuffle:  [V.ustaSide],
  f_split:    [V.rspaSplit, V.mbSplit],
  f_redlight: [V.ustaBungee],
  c_bounceup: [V.ustaJacks, V.esRacket],
  c_bouncedown: [V.esRacket],
  c_flip:     [V.esRacket],
  c_balloon:  [V.esBalloons],
  c_catch:    [V.ltaSwitch, V.ltaPirate],
  c_balance:  [V.ustaBungee],
  fh_drop:    [V.taForehand, V.tmForehand],
  fh_feed:    [V.tmForehand],
  fh_wall:    [V.ustaWall],
  fh_basket:  [V.taForehand],
  bh_drop:    [V.tmBackhand],
  bh_mirror:  [V.tmBackhand],
  bh_switch:  [V.ltaTrapTap, V.pmKids],
  bh_wall:    [V.ustaWall],
  s_rocket:   [V.tmServe],
  s_toss:     [V.taServe, V.tmServe],
  s_serve:    [V.taServe, V.tmServe],
  s_bucket:   [V.taServe],
  v_catch:    [V.ltaHigh5, V.taVolley],
  v_pat:      [V.taVolley],
  v_wall:     [V.ustaWall, V.taVolley],
  g_rally:    [V.ltaHandBall, V.ltaHigh5, V.pmRally],
  g_floor:    [V.ltaFloor],
  g_balloonbattle: [V.esBalloons],
  g_kingqueen: [V.pmRally],
  g_colors:   [V.ustaReact],
  cd_stretch: [V.ckStretch, V.ckCalm],
  cd_breath:  [V.gnBear],
};
