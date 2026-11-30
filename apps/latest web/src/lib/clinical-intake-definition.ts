/** Faithful DOCX transcription. Em dash punctuation is normalized to hyphens.
 * Visibility inputs show_menstrual_health and show_perimenopause_menopause are
 * externally derived: the source supplies no precise eligibility thresholds.
 * Consumers must also honor ancestor conditions when evaluating follow-ups.
 * Labels retain source asterisks; required mirrors only explicit source markers.
 */
export interface IntakeCondition { field: string; equals?: Array<string | boolean>; includes?: string[] }
export interface IntakeField {
  id: string; label: string;
  type: 'short_text'|'long_text'|'email'|'phone'|'date'|'number'|'time'|'single_choice'|'multi_choice'|'scale'|'medication_list'|'bristol';
  required?: boolean; options?: string[]; help?: string; min?: number; max?: number;
  condition?: IntakeCondition; placeholder?: string;
}
export interface IntakeSection { id: string; title: string; description?: string; fields: IntakeField[] }
export interface IntakeStep { id: string; title: string; sections: IntakeSection[] }

export const INTAKE_STEPS: IntakeStep[] = [
  {
    "id": "step_1",
    "title": "Let's Start With You",
    "sections": [
      {
        "id": "about_you",
        "title": "Let's Start With You",
        "fields": [
          {
            "id": "first_name",
            "label": "First name*",
            "type": "short_text",
            "required": true
          },
          {
            "id": "last_name",
            "label": "Last name*",
            "type": "short_text",
            "required": true
          },
          {
            "id": "preferred_name",
            "label": "Preferred name",
            "type": "short_text",
            "help": "What would you like us to call you?"
          },
          {
            "id": "date_of_birth",
            "label": "Date of birth*",
            "type": "date",
            "required": true,
            "placeholder": "DD/MM/YYYY"
          },
          {
            "id": "email_address",
            "label": "Email address*",
            "type": "email",
            "required": true
          },
          {
            "id": "mobile_number",
            "label": "Mobile number*",
            "type": "phone",
            "required": true
          },
          {
            "id": "sex_assigned_at_birth",
            "label": "Sex assigned at birth*",
            "type": "single_choice",
            "required": true,
            "options": [
              "Female",
              "Male",
              "Intersex"
            ],
            "help": "This helps us interpret certain health information, hormone patterns and pathology results."
          },
          {
            "id": "gender_identity",
            "label": "Gender identity",
            "type": "single_choice",
            "options": [
              "Woman",
              "Man",
              "Non-binary",
              "Another identity",
              "Prefer not to say"
            ],
            "help": "Optional."
          },
          {
            "id": "residential_address",
            "label": "Residential address*",
            "type": "short_text",
            "required": true
          },
          {
            "id": "height_cm",
            "label": "Height (cm)",
            "type": "number"
          },
          {
            "id": "current_weight_kg",
            "label": "Current weight (kg)",
            "type": "number"
          },
          {
            "id": "work_or_study",
            "label": "What do you do for work or study?",
            "type": "short_text"
          },
          {
            "id": "typical_workday",
            "label": "What does a typical workday look like?",
            "type": "single_choice",
            "options": [
              "Mostly desk-based",
              "Mostly on my feet",
              "Physically active/manual work",
              "Mostly outdoors",
              "Shift work",
              "A mixture",
              "Currently not working/studying",
              "Other"
            ]
          }
        ],
        "description": "NEW INTAKE FORM\n\nWelcome to The Feel Good Society.\nYour health is personal, and your care should be too.\n\nThis form helps us understand your health history, current symptoms, lifestyle and goals so your practitioner can build a clearer picture of what may be influencing how you feel.\n\nPlease answer as openly and accurately as you can. There are no perfect answers. We simply want to understand you.\n\nWarmly,\nSuzzi Hartery\n\nFounder & B.HSc Naturopath (Distinction ECNH)\nThe Feel Good Society Pty Ltd\nMaster’s - Women’s & Children’s Health (High Distinction UTS)\nAdjunct Fellow, National Centre for Naturopathic Medicine SCU\nCo-Director Good Human Impact Fund Ltd"
      }
    ]
  },
  {
    "id": "step_2",
    "title": "Your Details",
    "sections": [
      {
        "id": "your_healthcare",
        "title": "Your Healthcare",
        "fields": [
          {
            "id": "gp_name",
            "label": "GP / Doctor's name",
            "type": "short_text"
          },
          {
            "id": "clinic_name",
            "label": "Clinic name",
            "type": "short_text"
          }
        ]
      },
      {
        "id": "medicare_details",
        "title": "Medicare Details",
        "fields": [
          {
            "id": "medicare_card_number",
            "label": "Medicare card number",
            "type": "short_text"
          },
          {
            "id": "medicare_irn",
            "label": "Individual Reference Number (IRN)",
            "type": "number",
            "help": "This is the number next to your name on your Medicare card."
          },
          {
            "id": "medicare_expiry_date",
            "label": "Medicare expiry date",
            "type": "short_text",
            "help": "We collect your Medicare details where required to support identification, pathology and healthcare services associated with your care. Your personal and health information is handled in accordance with The Feel Good Society's Privacy Policy.",
            "placeholder": "MM/YYYY"
          }
        ]
      },
      {
        "id": "emergency_contact",
        "title": "Emergency Contact",
        "fields": [
          {
            "id": "emergency_contact_name",
            "label": "Emergency contact name*",
            "type": "short_text",
            "required": true
          },
          {
            "id": "emergency_contact_relationship",
            "label": "Relationship to you*",
            "type": "short_text",
            "required": true
          },
          {
            "id": "emergency_contact_phone",
            "label": "Emergency contact phone number*",
            "type": "phone",
            "required": true
          },
          {
            "id": "heard_about_us",
            "label": "How did you hear about The Feel Good Society?",
            "type": "single_choice",
            "options": [
              "Friend or family",
              "Healthcare practitioner",
              "Instagram",
              "Facebook",
              "Google",
              "Event",
              "Podcast / media",
              "Returning client",
              "Other"
            ]
          },
          {
            "id": "referred_by_someone",
            "label": "Were you referred by someone?",
            "type": "single_choice",
            "options": [
              "Yes",
              "No"
            ],
            "help": "If YES:"
          },
          {
            "id": "referrer_name",
            "label": "Who can we thank?",
            "type": "short_text",
            "condition": {
              "field": "referred_by_someone",
              "equals": [
                "Yes"
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "step_3",
    "title": "What Would You Like to Feel Better?",
    "sections": [
      {
        "id": "health_goals",
        "title": "What Would You Like to Feel Better?",
        "fields": [
          {
            "id": "current_support",
            "label": "What would you most like support with right now?*",
            "type": "long_text",
            "required": true,
            "help": "Tell us what's been happening, approximately when it started and what you'd most like to change."
          },
          {
            "id": "health_focus",
            "label": "Which areas of your health would you most like us to focus on?*",
            "type": "multi_choice",
            "required": true,
            "options": [
              "Energy & fatigue",
              "Sleep",
              "Stress",
              "Mood & emotional wellbeing",
              "Focus, memory & brain fog",
              "Gut & digestion",
              "Hormone health",
              "Menstrual health",
              "Fertility & preconception",
              "Pregnancy & postpartum",
              "Perimenopause & menopause",
              "Thyroid health",
              "Weight & body composition",
              "Blood sugar & metabolic health",
              "Skin health",
              "Hair health",
              "Immune health",
              "Inflammation & pain",
              "Heart & cardiovascular health",
              "Sexual health & libido",
              "Men's health",
              "Healthy ageing & longevity",
              "General health optimisation",
              "Other"
            ],
            "help": "Select all that apply."
          },
          {
            "id": "feeling_well_before",
            "label": "Think back to a time when you felt really well. What felt different compared with now?",
            "type": "long_text",
            "help": "This might relate to your energy, mood, sleep, digestion, hormones, weight, mental clarity or simply how you felt in yourself."
          },
          {
            "id": "health_changes_started",
            "label": "When did you first notice that your health wasn't feeling like you?",
            "type": "long_text",
            "help": "Tell us roughly when things began to change and whether anything significant was happening around that time."
          },
          {
            "id": "overall_health",
            "label": "Overall, how would you rate your health right now?",
            "type": "scale",
            "help": "1 – Really struggling → 10 – Feeling great",
            "min": 1,
            "max": 10
          }
        ]
      }
    ]
  },
  {
    "id": "step_4",
    "title": "Your Health Story",
    "sections": [
      {
        "id": "health_history",
        "title": "Your Health Story",
        "fields": [
          {
            "id": "diagnosed_conditions",
            "label": "Do you currently have, or have you previously been diagnosed with, any health conditions?*",
            "type": "single_choice",
            "required": true,
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES → show:"
          },
          {
            "id": "conditions_hormonal_endocrine",
            "label": "Hormonal & Endocrine",
            "type": "multi_choice",
            "options": [
              "Thyroid condition",
              "PCOS",
              "Endometriosis",
              "Adenomyosis",
              "Fibroids",
              "Ovarian cysts",
              "Type 1 diabetes",
              "Type 2 diabetes",
              "Insulin resistance / prediabetes",
              "Other hormonal/endocrine condition"
            ],
            "condition": {
              "field": "diagnosed_conditions",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "conditions_heart_metabolic",
            "label": "Heart & Metabolic Health",
            "type": "multi_choice",
            "options": [
              "High blood pressure",
              "Low blood pressure",
              "High cholesterol",
              "Heart condition",
              "Arrhythmia",
              "Blood clot / DVT",
              "Stroke / TIA",
              "Other"
            ],
            "condition": {
              "field": "diagnosed_conditions",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "conditions_digestive",
            "label": "Gut & Digestive Health",
            "type": "multi_choice",
            "options": [
              "Reflux / GORD",
              "Irritable bowel syndrome (IBS)",
              "Inflammatory bowel disease",
              "Coeliac disease",
              "Gastritis / ulcer",
              "Gallbladder disease",
              "Liver disease",
              "Other digestive condition"
            ],
            "condition": {
              "field": "diagnosed_conditions",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "conditions_immune",
            "label": "Immune & Inflammatory",
            "type": "multi_choice",
            "options": [
              "Autoimmune condition",
              "Rheumatoid arthritis",
              "Fibromyalgia",
              "ME / chronic fatigue syndrome",
              "Recurrent infections",
              "Other"
            ],
            "condition": {
              "field": "diagnosed_conditions",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "conditions_neurological_mental",
            "label": "Neurological & Mental Health",
            "type": "multi_choice",
            "options": [
              "Anxiety",
              "Depression",
              "ADHD",
              "Autism",
              "Migraine",
              "Epilepsy / seizures",
              "Other neurological condition",
              "Other mental health condition"
            ],
            "condition": {
              "field": "diagnosed_conditions",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "conditions_respiratory",
            "label": "Respiratory",
            "type": "multi_choice",
            "options": [
              "Asthma",
              "Sleep apnoea",
              "Chronic respiratory condition",
              "Other"
            ],
            "condition": {
              "field": "diagnosed_conditions",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "conditions_other",
            "label": "Other",
            "type": "multi_choice",
            "options": [
              "Kidney disease",
              "Cancer",
              "Other significant condition"
            ],
            "condition": {
              "field": "diagnosed_conditions",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "condition_details",
            "label": "Tell us a little more about anything you've selected.",
            "type": "long_text",
            "help": "Include approximately when you were diagnosed and any treatment you're currently receiving.",
            "condition": {
              "field": "diagnosed_conditions",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "cancer_history",
            "label": "Have you ever been diagnosed with cancer?*",
            "type": "single_choice",
            "required": true,
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:"
          },
          {
            "id": "cancer_details",
            "label": "Please tell us the type, approximate date of diagnosis and treatment received.",
            "type": "long_text",
            "condition": {
              "field": "cancer_history",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "surgery_history",
            "label": "Have you ever had surgery?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:"
          },
          {
            "id": "surgery_details",
            "label": "Please list the surgery and approximate date.",
            "type": "long_text",
            "condition": {
              "field": "surgery_history",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "hospital_history",
            "label": "Have you ever been admitted to hospital or experienced a significant illness or infection?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:"
          },
          {
            "id": "hospital_details",
            "label": "Tell us what happened and approximately when.",
            "type": "long_text",
            "condition": {
              "field": "hospital_history",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "head_injury_history",
            "label": "Have you ever experienced a significant head injury or concussion?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:"
          },
          {
            "id": "head_injury_details",
            "label": "Tell us approximately when and whether you experienced any ongoing symptoms.",
            "type": "long_text",
            "condition": {
              "field": "head_injury_history",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "childhood_history",
            "label": "Is there anything significant about your health during childhood that you think we should know?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "For example, recurrent infections, frequent antibiotics, significant illness, surgery or hospitalisation.\nIf YES:"
          },
          {
            "id": "childhood_details",
            "label": "If YES:",
            "type": "long_text",
            "condition": {
              "field": "childhood_history",
              "equals": [
                "Yes"
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "step_5",
    "title": "Medicines, Supplements & Safety",
    "sections": [
      {
        "id": "medicines_supplements_safety",
        "title": "Medicines, Supplements & Safety",
        "fields": [
          {
            "id": "prescription_medicines",
            "label": "Are you currently taking any prescription medicines?*",
            "type": "single_choice",
            "required": true,
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:"
          },
          {
            "id": "prescription_medication_list",
            "label": "Medicine / product name",
            "type": "medication_list",
            "help": "For each medicine:\nMedicine / product name\n[Short text]\nDose\n[Short text]\nHow often do you take it?\n[Short text]\nWhat do you take it for?\n[Short text]\nHow long have you been taking it?\n[Short text]\n+ Add another\nPlease include prescription medicines, contraceptives, hormone therapies, GLP-1 medicines, inhalers, creams and any other prescribed or self-supplied medicines.",
            "condition": {
              "field": "prescription_medicines",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "peptides",
            "label": "Do you currently use any peptides or injectable therapies?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:"
          },
          {
            "id": "peptide_list",
            "label": "Name / product",
            "type": "medication_list",
            "help": "Name / product\nDose\nHow often\nReason for use\n+ Add another",
            "condition": {
              "field": "peptides",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "otc_medicines",
            "label": "Do you regularly take any over-the-counter medicines?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:"
          },
          {
            "id": "otc_details",
            "label": "If YES:",
            "type": "long_text",
            "condition": {
              "field": "otc_medicines",
              "equals": [
                "Yes"
              ]
            },
            "help": "Include things such as pain relief, antihistamines, antacids and sleep aids."
          },
          {
            "id": "supplements",
            "label": "Are you currently taking any nutritional supplements or herbal medicines?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:"
          },
          {
            "id": "supplement_list",
            "label": "Supplement / product",
            "type": "medication_list",
            "help": "For each:\nSupplement / product\nBrand\nDose\nHow often\nReason for taking\n+ Add another",
            "condition": {
              "field": "supplements",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "allergies",
            "label": "Do you have any known allergies or previous reactions to medicines, supplements, herbs or foods?*",
            "type": "single_choice",
            "required": true,
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:"
          },
          {
            "id": "allergy_details",
            "label": "Tell us what you react to and what happens.",
            "type": "long_text",
            "condition": {
              "field": "allergies",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "cannot_take",
            "label": "Is there anything you know you cannot take or would prefer not to take?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:"
          },
          {
            "id": "cannot_take_details",
            "label": "If YES:",
            "type": "long_text",
            "condition": {
              "field": "cannot_take",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "pregnant",
            "label": "Are you currently pregnant?*",
            "type": "single_choice",
            "required": true,
            "options": [
              "No",
              "Yes",
              "Unsure"
            ],
            "help": "If YES:"
          },
          {
            "id": "pregnancy_weeks",
            "label": "How many weeks pregnant are you?",
            "type": "number",
            "condition": {
              "field": "pregnant",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "trying_to_conceive",
            "label": "Are you currently trying to conceive?*",
            "type": "single_choice",
            "required": true,
            "options": [
              "No",
              "Yes"
            ]
          },
          {
            "id": "breastfeeding",
            "label": "Are you currently breastfeeding?*",
            "type": "single_choice",
            "required": true,
            "options": [
              "No",
              "Yes"
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "step_6",
    "title": "What Have You Been Noticing?",
    "sections": [
      {
        "id": "current_symptoms",
        "title": "What Have You Been Noticing?",
        "fields": [
          {
            "id": "symptoms_energy",
            "label": "Energy & Metabolism",
            "type": "multi_choice",
            "options": [
              "Low energy",
              "Persistent fatigue",
              "Afternoon energy crash",
              "Feeling unusually cold",
              "Feeling unusually hot",
              "Cold hands or feet",
              "Unexplained weight gain",
              "Unexplained weight loss",
              "Difficulty losing weight",
              "Increased hunger",
              "Sugar cravings",
              "Shaky, weak or irritable when hungry",
              "Excessive thirst",
              "Other"
            ]
          },
          {
            "id": "symptoms_brain",
            "label": "Brain, Focus & Nervous System",
            "type": "multi_choice",
            "options": [
              "Brain fog",
              "Difficulty concentrating",
              "Memory changes",
              "Headaches",
              "Migraines",
              "Dizziness / light-headedness",
              "Fainting",
              "Pins and needles / tingling",
              "Numbness",
              "Tremor",
              "Muscle weakness",
              "Balance problems",
              "Vertigo",
              "Other"
            ]
          },
          {
            "id": "symptoms_mood",
            "label": "Mood & Stress",
            "type": "multi_choice",
            "options": [
              "Anxiety",
              "Low mood",
              "Irritability",
              "Mood changes",
              "Feeling overwhelmed",
              "Panic attacks",
              "Low motivation",
              "Feeling wired or on edge",
              "Difficulty switching off",
              "Other"
            ]
          },
          {
            "id": "symptoms_sleep",
            "label": "Sleep",
            "type": "multi_choice",
            "options": [
              "Difficulty falling asleep",
              "Waking during the night",
              "Waking too early",
              "Unrefreshing sleep",
              "Snoring",
              "Restless legs",
              "Waking with a dry mouth",
              "Waking with headaches",
              "Daytime sleepiness",
              "Other"
            ]
          },
          {
            "id": "symptoms_gut",
            "label": "Gut & Digestion",
            "type": "multi_choice",
            "options": [
              "Bloating",
              "Excessive gas",
              "Abdominal discomfort/pain",
              "Reflux / heartburn",
              "Indigestion",
              "Nausea",
              "Constipation",
              "Loose stools / diarrhoea",
              "Alternating constipation and diarrhoea",
              "Bowel urgency",
              "Floating or oily stools",
              "Mucus in stool",
              "Blood in stool",
              "Undigested food in stool",
              "Food reactions",
              "Appetite changes",
              "Other"
            ]
          },
          {
            "id": "symptoms_skin_hair_nails",
            "label": "Skin, Hair & Nails",
            "type": "multi_choice",
            "options": [
              "Acne",
              "Eczema",
              "Dermatitis",
              "Psoriasis",
              "Rashes",
              "Itching",
              "Hives",
              "Dry skin",
              "Easy bruising",
              "Slow wound healing",
              "Hair thinning",
              "Hair loss",
              "Brittle nails",
              "Other"
            ]
          },
          {
            "id": "symptoms_immune",
            "label": "Immune & Inflammation",
            "type": "multi_choice",
            "options": [
              "Frequent colds or infections",
              "Recurrent UTIs",
              "Swollen glands",
              "Allergies / hay fever",
              "Joint pain",
              "Joint stiffness",
              "Muscle aches",
              "Generalised pain",
              "Swelling / fluid retention",
              "Other"
            ]
          },
          {
            "id": "symptoms_heart",
            "label": "Heart & Circulation",
            "type": "multi_choice",
            "options": [
              "Heart palpitations",
              "Racing heart",
              "Chest discomfort",
              "Shortness of breath",
              "Dizziness on standing",
              "Cold extremities",
              "Varicose veins",
              "Swelling in hands, feet or ankles",
              "Other"
            ]
          },
          {
            "id": "symptoms_respiratory",
            "label": "Respiratory & Sinus",
            "type": "multi_choice",
            "options": [
              "Sinus congestion",
              "Recurrent sinusitis",
              "Chronic cough",
              "Wheezing",
              "Breathing difficulties",
              "Other"
            ]
          },
          {
            "id": "symptoms_urinary_sexual",
            "label": "Urinary & Sexual Health",
            "type": "multi_choice",
            "options": [
              "Frequent urination",
              "Urinary urgency",
              "Recurrent UTIs",
              "Low libido",
              "Pain with sex",
              "Vaginal dryness",
              "Erectile difficulties",
              "Other"
            ]
          },
          {
            "id": "other_symptoms",
            "label": "Is there anything else your body has been doing that you think we should know about?",
            "type": "long_text"
          }
        ],
        "description": "Our bodies give us clues in lots of different ways. Select anything you're currently experiencing or that regularly affects you."
      }
    ]
  },
  {
    "id": "step_7",
    "title": "Your Daily Foundations",
    "sections": [
      {
        "id": "digestion_bowels",
        "title": "Digestion & Bowels",
        "fields": [
          {
            "id": "bowel_frequency",
            "label": "How often do you usually open your bowels?",
            "type": "single_choice",
            "options": [
              "More than 3 times per day",
              "2–3 times per day",
              "Once per day",
              "Every second day",
              "Fewer than 3 times per week",
              "It varies considerably"
            ]
          },
          {
            "id": "bristol_stool",
            "label": "Which Bristol Stool Chart type best represents your usual bowel movement?",
            "type": "bristol",
            "options": [
              "Type 1",
              "Type 2",
              "Type 3",
              "Type 4",
              "Type 5",
              "Type 6",
              "Type 7",
              "It varies"
            ],
            "help": "[DISPLAY BRISTOL STOOL CHART]"
          },
          {
            "id": "digestive_testing",
            "label": "Have you ever had digestive investigations or testing?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:"
          },
          {
            "id": "digestive_testing_details",
            "label": "What testing or investigations have you had, approximately when, and what were the findings?",
            "type": "long_text",
            "condition": {
              "field": "digestive_testing",
              "equals": [
                "Yes"
              ]
            }
          }
        ]
      },
      {
        "id": "food_nutrition",
        "title": "Food & Nutrition",
        "fields": [
          {
            "id": "daily_food_drink",
            "label": "Tell us what you typically eat and drink in a day.",
            "type": "long_text",
            "help": "Include your usual meals, snacks and approximate times. Don't change anything for us - we want to understand what's normal for you."
          },
          {
            "id": "eating_approach",
            "label": "Do you follow a particular way of eating?",
            "type": "multi_choice",
            "options": [
              "No particular approach",
              "Mediterranean-style",
              "Vegetarian",
              "Vegan",
              "Pescatarian",
              "Gluten-free",
              "Dairy-free",
              "Low carbohydrate",
              "Ketogenic",
              "Intermittent fasting",
              "Paleo",
              "Carnivore",
              "Other"
            ]
          },
          {
            "id": "avoid_foods",
            "label": "Do you avoid any foods because of allergies, intolerances, symptoms or personal preference?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:"
          },
          {
            "id": "avoided_food_details",
            "label": "If YES:",
            "type": "long_text",
            "condition": {
              "field": "avoid_foods",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "water_intake",
            "label": "How much water do you usually drink each day?",
            "type": "single_choice",
            "options": [
              "Less than 1 litre",
              "1–2 litres",
              "2–3 litres",
              "More than 3 litres"
            ]
          },
          {
            "id": "caffeine_intake",
            "label": "How many caffeinated drinks do you usually have each day?",
            "type": "single_choice",
            "options": [
              "None",
              "1",
              "2",
              "3",
              "4+"
            ],
            "help": "If ≥1:"
          },
          {
            "id": "caffeine_types",
            "label": "What do you usually drink?",
            "type": "multi_choice",
            "options": [
              "Coffee",
              "Tea",
              "Energy drinks",
              "Cola / soft drink",
              "Other"
            ],
            "condition": {
              "field": "caffeine_intake",
              "equals": [
                "1",
                "2",
                "3",
                "4+"
              ]
            }
          }
        ]
      },
      {
        "id": "movement",
        "title": "Movement",
        "fields": [
          {
            "id": "exercise_frequency",
            "label": "How often do you intentionally exercise or move your body?",
            "type": "single_choice",
            "options": [
              "Rarely / never",
              "1–2 times per week",
              "3–4 times per week",
              "5–6 times per week",
              "Daily"
            ]
          },
          {
            "id": "exercise_types",
            "label": "What types of movement or exercise do you usually do?",
            "type": "long_text"
          }
        ]
      },
      {
        "id": "sleep",
        "title": "Sleep",
        "fields": [
          {
            "id": "bedtime",
            "label": "Usual bedtime",
            "type": "time"
          },
          {
            "id": "wake_time",
            "label": "Usual wake time",
            "type": "time"
          },
          {
            "id": "sleep_hours",
            "label": "Approximately how many hours do you sleep each night?",
            "type": "number"
          },
          {
            "id": "sleep_quality",
            "label": "How would you rate your sleep quality?",
            "type": "scale",
            "help": "1 – Very poor → 10 – Excellent",
            "min": 1,
            "max": 10
          }
        ]
      },
      {
        "id": "energy_mood_stress",
        "title": "Energy, Mood & Stress",
        "fields": [
          {
            "id": "energy_rating",
            "label": "How would you rate your usual energy?",
            "type": "scale",
            "help": "1 – Very low → 10 – Excellent",
            "min": 1,
            "max": 10
          },
          {
            "id": "lowest_energy",
            "label": "When is your energy usually lowest?",
            "type": "multi_choice",
            "options": [
              "Morning",
              "Late morning",
              "Afternoon",
              "Evening",
              "It varies"
            ]
          },
          {
            "id": "mood_rating",
            "label": "How would you rate your mood over the past few weeks?",
            "type": "scale",
            "help": "1 – Very low → 10 – Excellent",
            "min": 1,
            "max": 10
          },
          {
            "id": "stress_rating",
            "label": "How stressed have you felt over the past few weeks?",
            "type": "scale",
            "help": "1 – Very little stress → 10 – Extremely stressed",
            "min": 1,
            "max": 10
          },
          {
            "id": "stress_sources",
            "label": "What are the biggest sources of stress in your life right now?",
            "type": "long_text"
          }
        ]
      },
      {
        "id": "substances",
        "title": "Alcohol, Smoking & Other Substances",
        "fields": [
          {
            "id": "alcohol",
            "label": "Do you currently drink alcohol?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:"
          },
          {
            "id": "weekly_drinks",
            "label": "Approximately how many standard drinks do you have in an average week?",
            "type": "number",
            "condition": {
              "field": "alcohol",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "smoking_vaping",
            "label": "Do you currently smoke or vape?",
            "type": "single_choice",
            "options": [
              "Never",
              "Previously, but not now",
              "Occasionally",
              "Regularly"
            ],
            "help": "If CURRENT/PREVIOUS:"
          },
          {
            "id": "smoking_details",
            "label": "Tell us what you use or used, approximately how much and for how long.",
            "type": "long_text",
            "condition": {
              "field": "smoking_vaping",
              "equals": [
                "Previously, but not now",
                "Occasionally",
                "Regularly"
              ]
            }
          },
          {
            "id": "recreational_substances",
            "label": "Do you currently use recreational substances?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes",
              "Prefer not to say"
            ],
            "help": "If YES:"
          },
          {
            "id": "substance_details",
            "label": "Do you currently use recreational substances?",
            "type": "long_text",
            "condition": {
              "field": "recreational_substances",
              "equals": [
                "Yes"
              ]
            },
            "help": "This information is confidential and helps your practitioner make safer recommendations."
          }
        ]
      },
      {
        "id": "environment",
        "title": "Your Environment",
        "fields": [
          {
            "id": "environmental_exposures",
            "label": "Are you aware of any significant environmental or occupational exposures?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes",
              "Unsure"
            ],
            "help": "For example, mould or water damage, pesticides, solvents, heavy metals, dusts or industrial chemicals.\nIf YES/UNSURE:"
          },
          {
            "id": "exposure_details",
            "label": "If YES/UNSURE:",
            "type": "long_text",
            "condition": {
              "field": "environmental_exposures",
              "equals": [
                "Yes",
                "Unsure"
              ]
            }
          }
        ]
      },
      {
        "id": "menstrual_health",
        "title": "Menstrual Health",
        "fields": [
          {
            "id": "menstrual_periods",
            "label": "Do you currently have menstrual periods?",
            "type": "single_choice",
            "options": [
              "Yes",
              "No"
            ],
            "help": "If YES:",
            "condition": {
              "field": "show_menstrual_health",
              "equals": [
                true
              ]
            }
          },
          {
            "id": "last_period_start",
            "label": "When did your last period start?",
            "type": "date",
            "placeholder": "DD/MM/YYYY",
            "condition": {
              "field": "menstrual_periods",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "cycle_length",
            "label": "What is your average cycle length?",
            "type": "short_text",
            "placeholder": "Number / Unsure",
            "condition": {
              "field": "menstrual_periods",
              "equals": [
                "Yes"
              ]
            },
            "help": "[Number / Unsure]"
          },
          {
            "id": "bleeding_days",
            "label": "How many days do you usually bleed?",
            "type": "number",
            "condition": {
              "field": "menstrual_periods",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "cycles_regular",
            "label": "Are your cycles generally regular?",
            "type": "single_choice",
            "options": [
              "Yes",
              "No",
              "Unsure"
            ],
            "condition": {
              "field": "menstrual_periods",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "bleeding_description",
            "label": "How would you describe your usual bleeding?",
            "type": "single_choice",
            "options": [
              "Light",
              "Moderate",
              "Heavy",
              "Very heavy"
            ],
            "condition": {
              "field": "menstrual_periods",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "menstrual_symptoms",
            "label": "Do you experience any of the following?",
            "type": "multi_choice",
            "options": [
              "Painful periods",
              "Heavy bleeding",
              "Blood clots",
              "Spotting between periods",
              "PMS symptoms",
              "Significant mood changes before menstruation",
              "Breast tenderness",
              "Headaches/migraines around menstruation",
              "Acne around menstruation",
              "Irregular periods",
              "Missing periods",
              "None of these"
            ],
            "condition": {
              "field": "menstrual_periods",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "contraception",
            "label": "Are you currently using contraception?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:",
            "condition": {
              "field": "show_menstrual_health",
              "equals": [
                true
              ]
            }
          },
          {
            "id": "contraception_type",
            "label": "What type?",
            "type": "short_text",
            "condition": {
              "field": "contraception",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "hrt",
            "label": "Are you currently using menopausal hormone therapy/HRT?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:",
            "condition": {
              "field": "show_menstrual_health",
              "equals": [
                true
              ]
            }
          },
          {
            "id": "hrt_details",
            "label": "Please tell us what you're using and the dose if known.",
            "type": "long_text",
            "condition": {
              "field": "hrt",
              "equals": [
                "Yes"
              ]
            }
          }
        ],
        "description": "CONDITIONAL SECTION\nHormones & Reproductive Health\nThis isn't shown to everybody. Questions display according to age, sex assigned at birth, symptoms and earlier answers."
      },
      {
        "id": "fertility",
        "title": "Fertility",
        "fields": [
          {
            "id": "trying_duration",
            "label": "How long have you been trying to conceive?",
            "type": "short_text",
            "condition": {
              "field": "trying_to_conceive",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "fertility_testing",
            "label": "Have you had fertility investigations or treatment?",
            "type": "single_choice",
            "options": [
              "No",
              "Yes"
            ],
            "help": "If YES:",
            "condition": {
              "field": "trying_to_conceive",
              "equals": [
                "Yes"
              ]
            }
          },
          {
            "id": "fertility_testing_details",
            "label": "If YES:",
            "type": "long_text",
            "condition": {
              "field": "fertility_testing",
              "equals": [
                "Yes"
              ]
            }
          }
        ],
        "description": "CONDITIONAL SECTION\nHormones & Reproductive Health\nThis isn't shown to everybody. Questions display according to age, sex assigned at birth, symptoms and earlier answers.\nIf TRYING TO CONCEIVE:"
      },
      {
        "id": "perimenopause_menopause",
        "title": "Perimenopause & Menopause",
        "fields": [
          {
            "id": "menopause_symptoms",
            "label": "Have you noticed any of the following?",
            "type": "multi_choice",
            "options": [
              "Changes in cycle length",
              "Changes in menstrual flow",
              "Hot flushes",
              "Night sweats",
              "Sleep changes",
              "Mood changes",
              "Brain fog",
              "Vaginal dryness",
              "Low libido",
              "Weight/body composition changes",
              "Joint or muscle changes",
              "Other"
            ],
            "condition": {
              "field": "show_perimenopause_menopause",
              "equals": [
                true
              ]
            }
          }
        ],
        "description": "CONDITIONAL SECTION\nHormones & Reproductive Health\nThis isn't shown to everybody. Questions display according to age, sex assigned at birth, symptoms and earlier answers.\nIf relevant:"
      },
      {
        "id": "family_health",
        "title": "Family Health",
        "fields": [
          {
            "id": "family_conditions",
            "label": "Are there significant health conditions in your biological family?",
            "type": "multi_choice",
            "options": [
              "Heart disease",
              "High blood pressure",
              "High cholesterol",
              "Stroke",
              "Diabetes",
              "Thyroid disease",
              "Autoimmune disease",
              "Cancer",
              "Dementia / neurodegenerative disease",
              "Mental health conditions",
              "Other",
              "None that I know of"
            ],
            "help": "If selected:"
          },
          {
            "id": "family_condition_details",
            "label": "Please tell us who was affected, the condition and approximately what age it developed, if known.",
            "type": "long_text",
            "condition": {
              "field": "family_conditions",
              "includes": [
                "Heart disease",
                "High blood pressure",
                "High cholesterol",
                "Stroke",
                "Diabetes",
                "Thyroid disease",
                "Autoimmune disease",
                "Cancer",
                "Dementia / neurodegenerative disease",
                "Mental health conditions",
                "Other"
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "step_8",
    "title": "What Does Feeling Good Look Like for You?",
    "sections": [
      {
        "id": "future_health",
        "title": "What Does Feeling Good Look Like for You?",
        "fields": [
          {
            "id": "six_month_improvements",
            "label": "When you wake up six months from now feeling noticeably better, what would have improved?*",
            "type": "long_text",
            "required": true
          },
          {
            "id": "improvement_1",
            "label": "1.",
            "type": "short_text",
            "required": true,
            "help": "What are the three biggest improvements you'd love to see in your health?*"
          },
          {
            "id": "improvement_2",
            "label": "2.",
            "type": "short_text",
            "required": true,
            "help": "What are the three biggest improvements you'd love to see in your health?*"
          },
          {
            "id": "improvement_3",
            "label": "3.",
            "type": "short_text",
            "required": true,
            "help": "What are the three biggest improvements you'd love to see in your health?*"
          },
          {
            "id": "why_health_matters",
            "label": "Why does improving your health matter to you right now?",
            "type": "long_text"
          },
          {
            "id": "health_barriers",
            "label": "What tends to make looking after your health difficult?",
            "type": "multi_choice",
            "options": [
              "Time",
              "Work",
              "Family responsibilities",
              "Stress",
              "Energy / fatigue",
              "Motivation",
              "Knowing what to do",
              "Staying consistent",
              "Cost",
              "Travel / shift work",
              "Other",
              "Nothing in particular"
            ],
            "help": "Select anything that applies."
          },
          {
            "id": "support_preferences",
            "label": "What kind of support helps you stay consistent?",
            "type": "multi_choice",
            "options": [
              "Clear steps to follow",
              "Understanding why something is recommended",
              "Regular practitioner check-ins",
              "Tracking my progress",
              "Accountability",
              "Keeping things simple",
              "Flexibility",
              "Encouragement",
              "Other"
            ]
          },
          {
            "id": "readiness",
            "label": "How ready do you feel to make changes to support your health?",
            "type": "scale",
            "help": "1 – Not ready yet → 10 – Very ready",
            "min": 1,
            "max": 10
          },
          {
            "id": "anything_else",
            "label": "Is there anything else you'd like your practitioner to know about you or your health?",
            "type": "long_text"
          }
        ]
      },
      {
        "id": "privacy_confidentiality_informed_consent",
        "title": "Privacy, Confidentiality & Informed Consent",
        "fields": [
          {
            "id": "information_accuracy",
            "label": "I confirm that the information provided in this intake form is accurate and complete to the best of my knowledge.",
            "type": "multi_choice",
            "options": [
              "I confirm that the information provided in this intake form is accurate and complete to the best of my knowledge."
            ]
          },
          {
            "id": "privacy_acknowledgement",
            "label": "I acknowledge that I have read and understood The Feel Good Society's Privacy Policy and understand how my personal and health information will be handled.",
            "type": "multi_choice",
            "options": [
              "I acknowledge that I have read and understood The Feel Good Society's Privacy Policy and understand how my personal and health information will be handled."
            ]
          },
          {
            "id": "informed_consent",
            "label": "I understand the nature and limitations of naturopathic healthcare and consent to receiving the services I have requested.",
            "type": "multi_choice",
            "options": [
              "I understand the nature and limitations of naturopathic healthcare and consent to receiving the services I have requested."
            ]
          },
          {
            "id": "full_name",
            "label": "Full Name",
            "type": "short_text"
          },
          {
            "id": "signature",
            "label": "Signature",
            "type": "short_text"
          },
          {
            "id": "date",
            "label": "Date",
            "type": "date"
          }
        ],
        "description": "FINAL\nAt The Feel Good Society, we are committed to protecting your personal and health information while providing personalised, evidence-informed healthcare.\nBy completing this intake form, you acknowledge and understand that:\nYour personal and health information will be collected, stored and used to assess your health needs, develop personalised recommendations, monitor progress and provide ongoing care.\nYour information may be shared with relevant healthcare providers, pathology laboratories or other service providers where necessary for your care, in accordance with applicable privacy requirements.\nDigital systems and technology may assist with clinical assessments, health reporting and service delivery. Any AI-assisted processing of identifiable health information will be explained separately where applicable.\nNaturopathic services complement, but do not replace, medical diagnosis, treatment or emergency care.\nRecommendations include nutritional, lifestyle and supplement interventions. Potential risks, benefits and limitations will be discussed where relevant.\nPathology testing may incur additional fees. Medicare bulk billing is subject to eligibility, clinical indication and an appropriate referral.\nYou have the right to ask questions, decline recommendations, request access to your health information and withdraw consent to proposed interventions.\nClient Declaration"
      }
    ]
  }
];

export const INTAKE_COMPLETION_MESSAGE = "You're All Done\nThank you for taking the time to tell me about you.\nAs your practitioner I will review your answers alongside testing to begin building a clearer picture of what your actually body needs.\nHere's to feeling good, daily.\nWarmly,\nSuzzi Hartery\nFounder & B.HSc Naturopath (Distinction ECNH) - The Feel Good Society Pty LtdMaster’s - Women’s & Children’s Health (High Distinction UTS)Adjunct Fellow, National Centre for Naturopathic Medicine SCUCo-Director Good Human Impact Fund Ltd";
