// FutStar — Banco dos 30 Desafios do Dia (pt-BR, es, en)
// Todos seguros e realizáveis sozinho com uma bola.

export interface DailyChallengeItem {
  id: string;
  durationMin: number;
  difficulty: 1 | 2 | 3;
  xp: 50;
  name: { pt: string; es: string; en: string };
  howTo: { pt: string; es: string; en: string };
}

export const DAILY_CHALLENGES: DailyChallengeItem[] = [
  {
    id: 'c01',
    durationMin: 10,
    difficulty: 1,
    xp: 50,
    name: {
      pt: 'Passe Curto',
      es: 'Pase Corto',
      en: 'Short Pass',
    },
    howTo: {
      pt: 'Toque a bola de primeira contra uma parede usando a parte interna do pé, alternando direita e esquerda.',
      es: 'Golpea el balón contra una pared con el interior del pie a un toque, alternando derecha e izquierda.',
      en: 'Pass the ball against a wall using the inside of your foot, alternating right and left.',
    },
  },
  {
    id: 'c02',
    durationMin: 15,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Drible 1x1',
      es: 'Regate 1x1',
      en: '1v1 Dribble',
    },
    howTo: {
      pt: 'Coloque uma garrafa ou cone à frente, finja ir para um lado e corte rápido para o outro com a bola.',
      es: 'Pon una botella o cono delante, amaga hacia un lado y cambia rápido hacia el otro con el balón.',
      en: 'Place a cone or bottle ahead, fake one way, and cut quickly to the other side with the ball.',
    },
  },
  {
    id: 'c03',
    durationMin: 10,
    difficulty: 1,
    xp: 50,
    name: {
      pt: 'Recepção no Peito',
      es: 'Control con el Pecho',
      en: 'Chest Control',
    },
    howTo: {
      pt: 'Jogue a bola para o alto com as mãos e amorteça suavemente no peito deixando-a cair nos seus pés.',
      es: 'Lanza el balón hacia arriba con las manos y amortígualo suave con el pecho dejándolo a tus pies.',
      en: 'Toss the ball up gently and cushion it with your chest so it drops softly to your feet.',
    },
  },
  {
    id: 'c04',
    durationMin: 20,
    difficulty: 3,
    xp: 50,
    name: {
      pt: 'Finalização no Gol',
      es: 'Definición al Arco',
      en: 'Goal Finishing',
    },
    howTo: {
      pt: 'Marque um alvo na parede ou entre dois objetos, dê um toque para ajeitar e faça o chute rasteiro no alvo.',
      es: 'Marca un objetivo en la pared o entre dos objetos, acomoda el balón y remata raso al blanco.',
      en: 'Mark a target on a wall or between two markers, take one setup touch, and shoot low at the target.',
    },
  },
  {
    id: 'c05',
    durationMin: 15,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Pressão Defensiva',
      es: 'Presión Defensiva',
      en: 'Defensive Press',
    },
    howTo: {
      pt: 'Deixe a bola parada no chão, dê passos curtos e rápidos em volta dela em posição baixa e recupere o controle.',
      es: 'Deja el balón quieto en el suelo, muévete con pasos rápidos alrededor en postura baja y tómalo de nuevo.',
      en: 'Leave the ball still on the ground, shuffle quickly around it in a low stance, and take control again.',
    },
  },
  {
    id: 'c06',
    durationMin: 10,
    difficulty: 1,
    xp: 50,
    name: {
      pt: 'Controle com a Sola',
      es: 'Control con la Suela',
      en: 'Sole Control',
    },
    howTo: {
      pt: 'Role a bola para frente, para trás e para os lados usando apenas a sola do pé, alternando os dois pés.',
      es: 'Rueda el balón adelante, atrás y a los lados usando solo la suela, alternando ambos pies.',
      en: 'Roll the ball forward, backward, and sideways using only the sole of your foot, switching feet.',
    },
  },
  {
    id: 'c07',
    durationMin: 15,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Finta de Corpo',
      es: 'Amague de Cuerpo',
      en: 'Body Feint',
    },
    howTo: {
      pt: 'Sem tocar na bola primeiro, incline o ombro para um lado e saia conduzindo rápido para o lado oposto.',
      es: 'Sin tocar primero el balón, inclina el hombro hacia un lado y sal conduciendo rápido al lado contrario.',
      en: 'Without touching the ball first, drop your shoulder one way and burst away in the opposite direction.',
    },
  },
  {
    id: 'c08',
    durationMin: 12,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Cabeceamento Suave',
      es: 'Cabeceo Suave',
      en: 'Soft Header',
    },
    howTo: {
      pt: 'Jogue a bola devagar para cima com as mãos e toque suavemente com a testa mantendo os olhos abertos.',
      es: 'Lanza el balón despacio hacia arriba con las manos y tócalo suave con la frente mirando el balón.',
      en: 'Toss the ball gently upward with your hands and tap it softly with your forehead, eyes open.',
    },
  },
  {
    id: 'c09',
    durationMin: 8,
    difficulty: 1,
    xp: 50,
    name: {
      pt: 'Cobrança Lateral',
      es: 'Saque de Banda',
      en: 'Throw-In',
    },
    howTo: {
      pt: 'Segure a bola com as duas mãos atrás da cabeça, mantenha os dois pés no chão e lance contra a parede para dominar na volta.',
      es: 'Sujeta el balón con ambas manos detrás de la cabeza, pies firmes en el suelo y lanza a la pared para controlar.',
      en: 'Hold the ball with both hands behind your head, keep both feet grounded, and throw against a wall to control.',
    },
  },
  {
    id: 'c10',
    durationMin: 15,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Cruzamento Rasteiro',
      es: 'Centro Raso',
      en: 'Low Cross',
    },
    howTo: {
      pt: 'Conduza a bola pela lateral e faça um passe firme e rasteiro tentando acertar um alvo marcado no chão.',
      es: 'Conduce el balón por un costado y envía un pase firme y raso buscando acertar un objetivo en el suelo.',
      en: 'Dribble along the side and send a firm low pass aiming at a target spot on the ground.',
    },
  },
  {
    id: 'c11',
    durationMin: 20,
    difficulty: 3,
    xp: 50,
    name: {
      pt: 'Chute de Voleio',
      es: 'Remate de Volea',
      en: 'Volley Kick',
    },
    howTo: {
      pt: 'Deixe a bola quicar na sua frente ou solte das mãos e faça um chute leve na altura da cintura em direção à parede.',
      es: 'Deja que el balón bote delante de ti o suéltalo y golpea suave a media altura hacia una pared.',
      en: 'Bounce the ball in front of you and strike it softly out of the air toward a wall.',
    },
  },
  {
    id: 'c12',
    durationMin: 10,
    difficulty: 1,
    xp: 50,
    name: {
      pt: 'Tabela na Parede',
      es: 'Pared Rápida',
      en: 'Wall One-Two',
    },
    howTo: {
      pt: 'Toque a bola na parede, dê dois passos para o lado para receber o retorno e domine com o pé de apoio firme.',
      es: 'Pasa el balón a la pared, muévete dos pasos a un lado para recibir el rebote y controla con firmeza.',
      en: 'Pass against a wall, take two steps sideways to receive the rebound, and control it cleanly.',
    },
  },
  {
    id: 'c13',
    durationMin: 12,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Condução em Zigue-Zague',
      es: 'Conducción en Zigzag',
      en: 'Zigzag Dribble',
    },
    howTo: {
      pt: 'Alinhe quatro objetos no chão com espaço entre eles e conduza a bola fazendo zigue-zague com toques curtos.',
      es: 'Alinea cuatro objetos en el suelo con espacio entre ellos y conduce en zigzag con toques cortos.',
      en: 'Line up four markers on the ground and dribble in a zigzag through them with short touches.',
    },
  },
  {
    id: 'c14',
    durationMin: 15,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Passe Firme',
      es: 'Pase Firme',
      en: 'Driven Pass',
    },
    howTo: {
      pt: 'Afaste-se alguns metros da parede e faça passes rasteiros mais firmes, controlando o retorno em dois toques.',
      es: 'Aléjate unos metros de la pared y envía pases rasos más firmes, controlando el regreso en dos toques.',
      en: 'Step a few meters back from a wall and hit firmer low passes, controlling the return in two touches.',
    },
  },
  {
    id: 'c15',
    durationMin: 10,
    difficulty: 1,
    xp: 50,
    name: {
      pt: 'Domínio na Coxa',
      es: 'Control con el Muslo',
      en: 'Thigh Control',
    },
    howTo: {
      pt: 'Jogue a bola para cima, amorteça na coxa com o joelho flexionado e domine no pé antes de ela tocar o chão.',
      es: 'Lanza el balón arriba, amortígualo con el muslo y recógelo con el pie antes de que toque el suelo.',
      en: 'Toss the ball up, cushion it with your thigh, and settle it onto your foot before it hits the ground.',
    },
  },
  {
    id: 'c16',
    durationMin: 15,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Sprint com Bola',
      es: 'Sprint con Balón',
      en: 'Ball Sprint',
    },
    howTo: {
      pt: 'Toque a bola à frente e acelere por alguns metros em linha reta, freando e parando a bola com a sola no final.',
      es: 'Adelanta el balón y acelera unos metros en línea recta, frenando con la suela al llegar al final.',
      en: 'Push the ball ahead and sprint a few meters in a straight line, stopping it cleanly with your sole.',
    },
  },
  {
    id: 'c17',
    durationMin: 20,
    difficulty: 3,
    xp: 50,
    name: {
      pt: 'Chute de Primeira',
      es: 'Remate de Primera',
      en: 'First-Time Shot',
    },
    howTo: {
      pt: 'Toque a bola na parede para ela voltar rolando e faça um chute direto sem dominar antes, mirando um ponto fixo.',
      es: 'Pasa el balón a la pared y, cuando regrese rodando, remata de primera sin pararlo hacia un punto fijo.',
      en: 'Pass against a wall and strike the rebound first-time without stopping it, aiming at a set spot.',
    },
  },
  {
    id: 'c18',
    durationMin: 12,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Deslocamento Defensivo',
      es: 'Desplazamiento Defensivo',
      en: 'Defensive Footwork',
    },
    howTo: {
      pt: 'Corra de costas com passadas curtas olhando para a bola parada à frente e avance rápido para conduzi-la.',
      es: 'Retrocede con pasos cortos mirando el balón delante y sal rápido hacia adelante para conducirlo.',
      en: 'Backpedal with quick steps while keeping eyes on the ball ahead, then burst forward to dribble it.',
    },
  },
  {
    id: 'c19',
    durationMin: 15,
    difficulty: 3,
    xp: 50,
    name: {
      pt: 'Elástico',
      es: 'Elástica',
      en: 'Elastico',
    },
    howTo: {
      pt: 'Empurre a bola para fora com a parte externa do pé e traga rápido para dentro com a parte interna no mesmo movimento.',
      es: 'Empuja el balón hacia afuera con el exterior del pie y tráelo rápido hacia adentro con el interior en un solo gesto.',
      en: 'Push the ball outward with the outside of your foot and snap it back inside in one smooth motion.',
    },
  },
  {
    id: 'c20',
    durationMin: 10,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Passe de Calcanhar',
      es: 'Pase de Tacón',
      en: 'Backheel Pass',
    },
    howTo: {
      pt: 'Conduza a bola devagar e dê um toque curto para trás com o calcanhar na direção da parede, girando para buscá-la.',
      es: 'Conduce despacio y da un toque corto hacia atrás con el tacón hacia la pared, girando para recogerlo.',
      en: 'Dribble slowly and tap a short backheel pass toward a wall, then turn quickly to collect it.',
    },
  },
  {
    id: 'c21',
    durationMin: 12,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Antecipação de Rebote',
      es: 'Anticipación de Rebote',
      en: 'Rebound Anticipation',
    },
    howTo: {
      pt: 'Toque a bola na parede, leia a direção do quique e dê um passo rápido à frente para dominar antes do segundo quique.',
      es: 'Pasa a la pared, lee el rebote y da un paso rápido adelante para controlar antes del segundo bote.',
      en: 'Pass off a wall, read the bounce, and step forward quickly to control it before the second bounce.',
    },
  },
  {
    id: 'c22',
    durationMin: 20,
    difficulty: 3,
    xp: 50,
    name: {
      pt: 'Sequência de Jogo',
      es: 'Secuencia de Juego',
      en: 'Match Sequence',
    },
    howTo: {
      pt: 'Combine em sequência um drible em um cone, um giro rápido e um passe firme contra a parede.',
      es: 'Combina seguidos un regate en un cono, un giro rápido y un pase firme contra la pared.',
      en: 'Chain together a cone dribble, a quick turn, and a firm pass against a wall.',
    },
  },
  {
    id: 'c23',
    durationMin: 10,
    difficulty: 1,
    xp: 50,
    name: {
      pt: 'Domínio no Ar',
      es: 'Control en el Aire',
      en: 'Air Control',
    },
    howTo: {
      pt: 'Jogue a bola um pouco acima da cabeça e faça o controle com o peito do pé para deixá-la parada perto de você.',
      es: 'Lanza el balón un poco arriba y contrólalo suave con el empeine para dejarlo cerca de ti.',
      en: 'Toss the ball slightly overhead and cushion it with your laces so it stops right beside you.',
    },
  },
  {
    id: 'c24',
    durationMin: 15,
    difficulty: 3,
    xp: 50,
    name: {
      pt: 'Chute no Canto',
      es: 'Remate al Ángulo',
      en: 'Corner Finish',
    },
    howTo: {
      pt: 'Coloque dois objetos marcando os cantos na parede, ajeite a bola com um toque e chute buscando acertar os cantos.',
      es: 'Coloca dos objetos marcando las esquinas en la pared, acomoda el balón y remata buscando las esquinas.',
      en: 'Mark two corners on a wall, take a setup touch, and place your shot into either corner.',
    },
  },
  {
    id: 'c25',
    durationMin: 12,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Giro Rápido',
      es: 'Giro Rápido',
      en: 'Quick Turn',
    },
    howTo: {
      pt: 'Conduza a bola até uma marca no chão, puxe para trás com a sola girando 180 graus e saia para o outro lado.',
      es: 'Conduce hasta una marca, pisa el balón atrás girando 180 grados y sal hacia el lado contrario.',
      en: 'Dribble to a mark, pull the ball back with your sole while turning 180 degrees, and accelerate back.',
    },
  },
  {
    id: 'c26',
    durationMin: 15,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Passe Entre Alvos',
      es: 'Pase Entre Objetivos',
      en: 'Through-Gate Pass',
    },
    howTo: {
      pt: 'Monte um pequeno portão com dois cones ou chinelos e passe a bola por dentro dele contra a parede.',
      es: 'Arma una pequeña puerta con dos conos o zapatillas y pasa el balón por en medio hacia la pared.',
      en: 'Set up a small gate with two cones or shoes and pass the ball cleanly through it off a wall.',
    },
  },
  {
    id: 'c27',
    durationMin: 10,
    difficulty: 1,
    xp: 50,
    name: {
      pt: 'Equilíbrio com Bola',
      es: 'Equilibrio con Balón',
      en: 'Ball Balance',
    },
    howTo: {
      pt: 'Faça embaixadinhas leves tentando manter a bola perto do corpo, contando quantos toques consegue sem cair.',
      es: 'Haz toques suaves intentando mantener el balón cerca del cuerpo sin que caiga al suelo.',
      en: 'Do light keep-ups keeping the ball close to your body, counting how many touches you get in a row.',
    },
  },
  {
    id: 'c28',
    durationMin: 15,
    difficulty: 3,
    xp: 50,
    name: {
      pt: 'Drible em Velocidade',
      es: 'Regate en Velocidad',
      en: 'Speed Dribble',
    },
    howTo: {
      pt: 'Conduza a bola em ritmo rápido usando a parte externa do pé e dê um corte seco antes de chegar ao marcador final.',
      es: 'Conduce rápido con el exterior del pie y realiza un corte seco justo antes de llegar al marcador final.',
      en: 'Dribble quickly using the outside of your foot and make a sharp cut just before the end marker.',
    },
  },
  {
    id: 'c29',
    durationMin: 12,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Visão Antes do Passe',
      es: 'Mirar Antes de Pasar',
      en: 'Scan & Pass',
    },
    howTo: {
      pt: 'Antes de tocar a bola na parede, levante a cabeça para olhar à frente, depois domine e passe olhando novamente.',
      es: 'Antes de pasar a la pared, levanta la cabeza para mirar adelante, controla y vuelve a pasar.',
      en: 'Before passing against the wall, lift your head to scan ahead, then receive and pass again.',
    },
  },
  {
    id: 'c30',
    durationMin: 15,
    difficulty: 2,
    xp: 50,
    name: {
      pt: 'Toque de Cabeça com Controle',
      es: 'Cabeceo con Control',
      en: 'Controlled Header',
    },
    howTo: {
      pt: 'Jogue a bola para cima, toque suave de cabeça para frente e corra dois passos para dominar no chão sem deixá-la escapar.',
      es: 'Lanza el balón arriba, cabecea suave hacia adelante y da dos pasos para controlarlo en el suelo.',
      en: 'Toss the ball up, head it gently forward, and take two steps to control it smoothly on the ground.',
    },
  },
];

export function getDayOfYearLocal(now = new Date()): number {
  const start = new Date(now.getFullYear(), 0, 0);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today.getTime() - start.getTime()) / 86400000);
}

export function getDailyChallenge(now = new Date()): DailyChallengeItem {
  const idx = getDayOfYearLocal(now) % DAILY_CHALLENGES.length;
  return DAILY_CHALLENGES[idx];
}
