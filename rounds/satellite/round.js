// Keep the image numbers in sync with media/satellite/HOST_NOTES.txt.
window.QUIZ_ROUNDS = window.QUIZ_ROUNDS || {};
window.QUIZ_ROUNDS['from-above'] = {
  id: 'from-above',
  name: 'From above',
  category: 'Satellite pictures',
  title: 'From above',
  theme: 'satellite',
  presentation: 'satellite',
  image: 'rounds/satellite/assets/orbital-earth.svg',
  questionDuration: 0,
  questions: [
    {
      id: 'satellite-01',
      text: 'What event is this?',
      answer: 'Burning Man',
      answerDetail: 'Black Rock City, Nevada, USA. A temporary city in the desert, photographed on 26 August 2024.',
      answerCredit: 'Contains modified Copernicus Sentinel data (2024), processed by ESA. CC BY-SA 3.0 IGO.',
      answerSource: 'https://www.esa.int/ESA_Multimedia/Images/2024/09/Earth_from_Space_Burning_Man_festival',
      media: { kind: 'image', src: 'media/satellite/01.jpg' }
    },
    {
      id: 'satellite-02',
      text: 'What event is this?',
      answer: 'The Suez Canal blockage',
      answerDetail: 'The Ever Given blocked the canal in March 2021. These ships were waiting near Port Said, at the northern entrance.',
      answerCredit: 'Contains modified Copernicus Sentinel data (2021), processed by ESA. CC BY-SA 3.0 IGO.',
      answerSource: 'https://www.esa.int/ESA_Multimedia/Images/2021/04/Suez_Canal_traffic_jam',
      imageModification: 'Still extracted from the source animation. Place names, date, scale and leader line removed using AI-assisted image editing.',
      media: { kind: 'image', src: 'media/satellite/02.png' }
    },
    {
      id: 'satellite-03',
      text: 'What event is this?',
      answer: 'The Hajj pilgrimage',
      answerDetail: 'Pilgrims circling the Kaaba at the Grand Mosque in Mecca, Saudi Arabia, during Hajj in 2019. Photographed by KhalifaSat.',
      answerCredit: 'KhalifaSat / Mohammed bin Rashid Space Centre / WAM, via The National.',
      answerSource: 'https://www.thenationalnews.com/uae/science/khalifasat-captures-stunning-image-of-hajj-pilgrimage-1.898294',
      media: { kind: 'image', src: 'media/satellite/03-hajj.jpg' }
    },
    {
      id: 'satellite-04',
      text: 'What event is this?',
      answer: 'The Beirut port explosion',
      answerDetail: 'Beirut, Lebanon, after the explosion on 4 August 2020. This satellite image, taken the following day, shows the blast crater beside the grain silos and the destroyed port warehouses.',
      answerCredit: '© 2020 European Space Imaging, via DLR / ZKI.',
      answerSource: 'https://activations.zki.dlr.de/en/activations/items/ACT148.html',
      media: { kind: 'image', src: 'media/satellite/04-beirut.jpg' }
    },
    {
      id: 'satellite-05',
      text: 'What event is this?',
      answer: 'The Covid-19 pandemic',
      answerDetail: 'Travel restrictions grounded flights around the world. The images show Victorville, Teruel, Lourdes and Alice Springs in May 2020.',
      answerCredit: 'Contains modified Copernicus Sentinel data (2020), processed by ESA. CC BY-SA 3.0 IGO.',
      answerSource: 'https://www.esa.int/ESA_Multimedia/Images/2020/06/Parked_planes',
      imageModification: 'Original four-panel composition retained. Place-name captions removed using AI-assisted image editing.',
      media: { kind: 'image', src: 'media/satellite/05.png' }
    }
  ]
};
