
const taxonomy = [
  {
    category: "Entertainment & Media",
    topics: [
      {
        name: "TV Shows & Series",
        description: "Television shows, episodes, seasons, characters, reviews, and discussions."
      },
      {
        name: "Movies & Cinema",
        description: "Films, cinema, directors, actors, movie reviews, and analysis."
      },
      {
        name: "Anime & Manga",
        description: "Japanese animation, manga, anime characters, series, and adaptations."
      },
      {
        name: "Fantasy & Science Fiction",
        description: "Fantasy worlds, fictional universes, mythology, magic, and science fiction."
      },
      {
        name: "Books & Literature",
        description: "Novels, books, authors, literary analysis, and reading recommendations."
      },
      {
        name: "Superheroes & Comics",
        description: "Comic books, superheroes, graphic novels, and comic universes."
      },
      {
        name: "Documentaries",
        description: "Documentary films, factual storytelling, and documentary series."
      },
      {
        name: "Music & Artists",
        description: "Music genres, musicians, albums, songs, and music discussions."
      },
      {
        name: "Celebrity & Pop Culture",
        description: "Public figures, celebrity culture, entertainment trends, and popular culture."
      },
      {
        name: "Storytelling & Screenwriting",
        description: "Narrative structure, plot development, character writing, and screenwriting."
      },
      {
        name: "TV & Film Critique",
        description: "Critical analysis of television episodes, films, cinematography, dialogue, and narrative themes."
      },
      {
        name: "Cinema & Directing",
        description: "Film theory, directing, blocking, cinematography, practical effects, sound design, and theatrical releases."
      }
    ]
  },

  {
    category: "Gaming",
    topics: [
      {
        name: "Video Games",
        description: "General discussions about video games, gaming experiences, and releases."
      },
      {
        name: "Game Reviews & Recommendations",
        description: "Game reviews, ratings, recommendations, and comparisons."
      },
      {
        name: "Game Mechanics",
        description: "Gameplay systems, combat mechanics, progression, balancing, and controls."
      },
      {
        name: "Game Development",
        description: "Game programming, development workflows, game engines, and production."
      },
      {
        name: "RPGs",
        description: "Role-playing games, character builds, quests, progression, and role-playing systems."
      },
      {
        name: "Action & Adventure",
        description: "Action games, adventure games, exploration, combat, and mission design."
      },
      {
        name: "Strategy Games",
        description: "Strategy, tactical gameplay, resource management, and strategic decision-making."
      },
      {
        name: "Multiplayer & Online Gaming",
        description: "Online multiplayer, cooperative gaming, competitive play, and matchmaking."
      },
      {
        name: "Indie Games",
        description: "Independent games, indie developers, and independent game releases."
      },
      {
        name: "Gaming Hardware",
        description: "Gaming PCs, consoles, controllers, peripherals, and gaming hardware."
      },
      {
        name: "Esports",
        description: "Competitive gaming, esports tournaments, professional players, and teams."
      },
      {
        name: "Gaming Lore & Storytelling",
        description: "Game universes, fictional histories, characters, lore, and narrative analysis."
      },
      {
        name: "Competitive Gaming",
        description: "Competitive matches, hero shooters, MOBA mechanics, meta strategy, lane tactics, and balance patches."
      },
      {
        name: "RPG & Narrative Games",
        description: "Turn-based and narrative RPGs, character builds, party synergies, and story analysis."
      },
      {
        name: "Game Audio & Sound Design",
        description: "Video game music, foley, procedural audio, dynamic combat soundtracks, and sound effects."
      },
      {
        name: "Computer Graphics & Shaders",
        description: "Game shaders, rendering pipelines, 2D/3D graphics, draw-call optimization, and visual effects."
      }
    ]
  },

  {
    category: "Human Psychology & Behavior",
    topics: [
      {
        name: "Cognitive Psychology",
        description: "Memory, attention, perception, learning, reasoning, and cognitive processes."
      },
      {
        name: "Human Behavior",
        description: "Human actions, behavioral patterns, social conduct, and behavioral explanations."
      },
      {
        name: "Personality",
        description: "Personality traits, personality theories, individual differences, and identity."
      },
      {
        name: "Social Psychology",
        description: "Social influence, group behavior, conformity, interpersonal dynamics, and social perception."
      },
      {
        name: "Emotional Intelligence",
        description: "Emotional awareness, emotional regulation, empathy, and emotional understanding."
      },
      {
        name: "Relationships & Attachment",
        description: "Romantic relationships, attachment styles, interpersonal bonds, and relationship dynamics."
      },
      {
        name: "Motivation & Discipline",
        description: "Motivation, self-control, consistency, discipline, and goal-oriented behavior."
      },
      {
        name: "Decision Making",
        description: "Human judgment, choices, risk perception, and decision-making processes."
      },
      {
        name: "Cognitive Biases",
        description: "Cognitive distortions, reasoning biases, heuristics, and flawed judgment."
      },
      {
        name: "Human Development",
        description: "Psychological development, childhood, adolescence, adulthood, and aging."
      },
      {
        name: "Habits & Behavioral Patterns",
        description: "Habit formation, behavioral conditioning, routines, and behavior modification."
      },
      {
        name: "Philosophy of Mind",
        description: "Consciousness, subjective experience, identity, mental states, and the nature of the mind."
      }
    ]
  },

  {
    category: "Technology & Computing",
    topics: [
      {
        name: "Software Engineering",
        description: "Software architecture, programming practices, testing, design patterns, and development methodologies."
      },
      {
        name: "Web Development",
        description: "Frontend development, backend development, web applications, and web technologies."
      },
      {
        name: "Mobile Development",
        description: "Mobile applications, Android, iOS, and cross-platform development."
      },
      {
        name: "Computer Hardware",
        description: "Processors, GPUs, memory, computer components, and hardware architecture."
      },
      {
        name: "Operating Systems",
        description: "Windows, Linux, macOS, system administration, and operating system internals."
      },
      {
        name: "Cloud Computing",
        description: "Cloud infrastructure, cloud platforms, deployment, and distributed cloud services."
      },
      {
        name: "Artificial Intelligence",
        description: "Artificial intelligence, generative AI, large language models, and intelligent systems."
      },
      {
        name: "Machine Learning",
        description: "Machine learning algorithms, deep learning, neural networks, and model training."
      },
      {
        name: "Cybersecurity",
        description: "Information security, vulnerabilities, ethical hacking, encryption, and cyber threats."
      },
      {
        name: "Blockchain & Web3",
        description: "Blockchain technology, decentralized applications, smart contracts, and Web3."
      },
      {
        name: "Databases",
        description: "Database systems, SQL, NoSQL, data modeling, and database management."
      },
      {
        name: "Networking",
        description: "Computer networks, network protocols, routing, switching, and network infrastructure."
      },
      {
        name: "Robotics & Automation",
        description: "Robotics, autonomous systems, embedded systems, and industrial automation."
      },
      {
        name: "Quantum Computing",
        description: "Quantum algorithms, quantum hardware, quantum information, and quantum computing research."
      },
      {
        name: "Systems Engineering",
        description: "Low-level performance engineering, distributed systems, kernel I/O, storage engines, concurrency, and benchmarking."
      },
      {
        name: "Robotics & Autonomy",
        description: "SLAM, sensor fusion, ROS 2, embedded control, perception, path planning, and autonomous mobile robots."
      },
      {
        name: "Embedded Systems & Hardware Control",
        description: "Microcontrollers, IMUs, CAN bus, power distribution boards, sensors, and real-time firmware."
      },
      {
        name: "Community Moderation & Trust",
        description: "Platform moderation policies, report calibration, spoiler enforcement, spam detection, and trust and safety workflows."
      }
    ]
  },

  {
    category: "Science & Education",
    topics: [
      {
        name: "Mathematics",
        description: "Mathematical theories, equations, proofs, statistics, and mathematical problem-solving."
      },
      {
        name: "Physics",
        description: "Classical physics, modern physics, mechanics, thermodynamics, and physical phenomena."
      },
      {
        name: "Chemistry",
        description: "Chemical reactions, compounds, organic chemistry, and chemical sciences."
      },
      {
        name: "Biology",
        description: "Living organisms, genetics, ecology, evolution, and biological sciences."
      },
      {
        name: "Astronomy & Space",
        description: "Astronomy, astrophysics, planets, stars, space exploration, and cosmology."
      },
      {
        name: "Neuroscience",
        description: "The brain, nervous system, neural processes, and neurological research."
      },
      {
        name: "Engineering",
        description: "Engineering disciplines, design, applied science, and engineering solutions."
      },
      {
        name: "Academic Research",
        description: "Scientific papers, research methodologies, academic findings, and scholarly discussions."
      },
      {
        name: "Learning & Study Techniques",
        description: "Study methods, learning strategies, educational resources, and academic improvement."
      },
      {
        name: "Scientific Discoveries",
        description: "New scientific findings, experiments, innovations, and research breakthroughs."
      }
    ]
  },

  {
    category: "Society, Politics & History",
    topics: [
      {
        name: "Politics & Governance",
        description: "Political systems, governments, political figures, elections, and public policy."
      },
      {
        name: "World History",
        description: "Historical events, civilizations, historical figures, and world history."
      },
      {
        name: "Ancient Civilizations",
        description: "Ancient societies, empires, archaeology, and historical civilizations."
      },
      {
        name: "Geopolitics",
        description: "International power relations, territorial disputes, strategic interests, and global affairs."
      },
      {
        name: "Economics",
        description: "Economic systems, macroeconomics, microeconomics, markets, and economic policy."
      },
      {
        name: "Religion & Culture",
        description: "Religious traditions, cultural practices, beliefs, and cultural identity."
      },
      {
        name: "Social Issues",
        description: "Social challenges, inequality, public concerns, and societal change."
      },
      {
        name: "Law & Justice",
        description: "Legal systems, legislation, courts, civil rights, and justice."
      },
      {
        name: "International Relations",
        description: "Diplomacy, international organizations, foreign policy, and international cooperation."
      },
      {
        name: "Philosophy & Ethics",
        description: "Ethical theories, philosophical arguments, morality, and fundamental questions."
      }
    ]
  },

  {
    category: "Health, Fitness & Lifestyle",
    topics: [
      {
        name: "Fitness & Exercise",
        description: "Workouts, strength training, exercise routines, and physical conditioning."
      },
      {
        name: "Nutrition",
        description: "Diet, food science, nutritional information, and eating habits."
      },
      {
        name: "Sports",
        description: "Sports events, athletes, teams, competitions, and sporting activities."
      },
      {
        name: "Mental Wellbeing",
        description: "Emotional wellbeing, stress management, mindfulness, and mental health discussions."
      },
      {
        name: "Sleep",
        description: "Sleep habits, sleep science, recovery, and sleep quality."
      },
      {
        name: "Personal Development",
        description: "Self-improvement, personal growth, confidence, and individual development."
      },
      {
        name: "Productivity",
        description: "Time management, organization, efficiency, and productivity methods."
      },
      {
        name: "Career & Professional Development",
        description: "Career planning, professional skills, employment, and workplace development."
      },
      {
        name: "Fashion & Style",
        description: "Clothing, fashion trends, personal style, and appearance."
      },
      {
        name: "Travel",
        description: "Travel experiences, destinations, tourism, and travel recommendations."
      }
    ]
  },

  {
    category: "Business & Finance",
    topics: [
      {
        name: "Entrepreneurship",
        description: "Starting businesses, entrepreneurship, business ownership, and venture creation."
      },
      {
        name: "Startups",
        description: "Startup companies, early-stage ventures, fundraising, and startup operations."
      },
      {
        name: "Investing",
        description: "Investment strategies, stocks, bonds, portfolios, and asset allocation."
      },
      {
        name: "Personal Finance",
        description: "Budgeting, saving, debt management, and personal financial planning."
      },
      {
        name: "Cryptocurrency",
        description: "Cryptocurrencies, digital assets, crypto markets, and decentralized finance."
      },
      {
        name: "Marketing",
        description: "Advertising, branding, digital marketing, and customer acquisition."
      },
      {
        name: "Business Strategy",
        description: "Business models, competitive strategy, management, and organizational decisions."
      },
      {
        name: "Economics & Markets",
        description: "Financial markets, market trends, trade, and economic developments."
      }
    ]
  },

  {
    category: "Arts & Creativity",
    topics: [
      {
        name: "Digital Art",
        description: "Digital illustration, digital painting, and computer-generated artwork."
      },
      {
        name: "Photography",
        description: "Photography techniques, equipment, composition, and photographic work."
      },
      {
        name: "Graphic Design",
        description: "Visual communication, typography, branding design, and graphic composition."
      },
      {
        name: "Illustration",
        description: "Traditional and digital illustration, drawing, and visual storytelling."
      },
      {
        name: "Creative Writing",
        description: "Fiction writing, poetry, creative expression, and literary creation."
      },
      {
        name: "Architecture",
        description: "Building design, architectural styles, urban design, and architecture."
      },
      {
        name: "Animation",
        description: "2D animation, 3D animation, motion graphics, and animation production."
      },
      {
        name: "Film Making",
        description: "Film production, cinematography, editing, directing, and filmmaking techniques."
      },
      {
        name: "Music Production",
        description: "Audio engineering, music composition, recording, and music production."
      }
    ]
  },

  {
    category: "Food & Culinary",
    topics: [
      {
        name: "Culinary Arts",
        description: "Home cooking, culinary techniques, flavor pairing, searing, and recipe preparation."
      },
      {
        name: "Baking & Fermentation",
        description: "Bread, sourdough, pastries, cookies, dough hydration, and fermentation techniques."
      },
      {
        name: "Meal Prep & Home Cooking",
        description: "Weeknight recipes, budget meal prep, kitchen tips, knife skills, and everyday cooking."
      }
    ]
  },

  {
    category: "Other",
    topics: [
      {
        name: "Other",
        description: "Content that does not meaningfully fit any of the available taxonomy topics."
      }
    ]
  }
];


// Flatten all individual topics.
// Parent categories are intentionally excluded from database records.
function getAllTopics() {
  return taxonomy.flatMap(category =>
    category.topics.map(topic => ({
      ...topic,
      category: category.category
    }))
  );
}


// Retrieve a topic using its exact database name.
function getTopicByName(name) {
  return getAllTopics().find(topic => topic.name === name) || null;
}


// Generate a readable taxonomy for the LLM prompt.
function formatTaxonomyForPrompt() {
  return taxonomy.map(category => {
    const topics = category.topics.map(topic =>
      `- ${topic.name}: ${topic.description}`
    ).join("\n");

    return `${category.category}\n${topics}`;
  }).join("\n\n");
}


// Validate taxonomy consistency at startup.
function validateTaxonomy() {
  const allTopics = getAllTopics();
  const names = allTopics.map(topic => topic.name);

  if (new Set(names).size !== names.length) {
    throw new Error("Duplicate topic names detected in taxonomy.");
  }

  if (!names.includes("Other")) {
    throw new Error("The taxonomy must include an Other topic.");
  }

  if (taxonomy.length === 0) {
    throw new Error("Taxonomy cannot be empty.");
  }

  return true;
}

validateTaxonomy();

module.exports = {
  taxonomy,
  getAllTopics,
  getTopicByName,
  formatTaxonomyForPrompt,
  validateTaxonomy
};
