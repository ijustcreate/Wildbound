// Original discussion prompts for the editions bundled in assets/portable-library.
// minPage is a zero-based source-page index: the next chapter/part opening,
// not an estimated percentage or an external edition's page number.
// The last seven prompts of every title require explicit finished status.
const section=(minPage,through,lines,finished=false)=>({minPage,through,finished,questions:lines.trim().split('\n').map(t=>t.trim()).filter(Boolean)});

const groups={
'dracula':[
section(22,'Chapter I',`
Why do you think Harker keeps a journal even on an ordinary business journey?
At what moment did the journey stop feeling like sightseeing to you?
How does Harker balance curiosity about local customs with his own assumptions?
Would you have accepted the villagers' warnings? What made them persuasive or doubtful?
What does the landscape tell us about Harker's feelings before he admits them?
Which detail of the journey made the strongest impression on you, and why?
What difference does following one traveller's perspective make to the suspense?`),
section(86,'Chapters II–V',`
How do the Count's manners make him both hospitable and unsettling?
What do the castle's locked doors tell us about the relationship between guest and host?
Why is a mirror such an effective way to disturb Harker's sense of normality?
What happens to Harker's confidence when he can no longer trust ordinary explanations?
Why does it matter that Mina and Lucy communicate in letters rather than through Harker's journal?
What do Lucy's suitors reveal about the ways Victorian society understood courtship?
Which moment at the castle made you think fear can sharpen observation rather than cloud it?`),
section(178,'Chapters VI–X',`
What does the account of the ship's voyage add that an ordinary narrator could not?
How does the Whitby setting change the atmosphere after the castle?
What does Mina's care for Lucy show about friendship?
What do Dr Seward's observations of Renfield reveal about the doctor's own limits?
How does Van Helsing respond differently to uncertainty than Seward?
What changes when the characters must care for someone while they do not understand her illness?
Which kind of evidence would you trust most in the journals and reports so far?`),
section(294,'Chapters XI–XVI',`
Why is it so difficult for the men to accept Van Helsing's explanation of Lucy's condition?
How does the way people speak about Lucy change after her death?
Did Arthur's grief make his response to Van Helsing more understandable or more troubling?
What is the emotional cost of choosing action when the truth sounds impossible?
Why are repeated visits to the churchyard more disturbing than a single encounter?
How do the men rely on trust in moments when scientific explanation fails them?
What does the group gain by bringing together separate records that no one person has fully understood?`),
section(443,'Chapters XVII–XXIV',`
How does Mina's careful use of documents change what the group can accomplish?
Does protecting Mina by keeping information from her seem wise in this part of the story?
What does Renfield's later behaviour make you reconsider about his earlier portrayal?
How does the group combine modern technology and older beliefs rather than choosing only one?
What does the search for the Count's boxes teach the group about patience and planning?
How do the characters decide when courage means acting and when it means listening?
What makes Mina's connection to the Count both a danger and a source of knowledge?`),
section(508,'Complete book',`
Did the final pursuit feel more like a triumph of friendship or a triumph of determination?
How did Quincey's sacrifice change your feelings about the ending?
Why might the book close by reflecting on proof rather than offering a complete victory speech?
Which character changed your idea of courage the most by the end?
What does the fate of the Count suggest about the difference between immortality and living well?
How would the whole story change if it were told only by Mina, rather than by the collection of voices?
What do you think Stoker leaves unresolved about scientific knowledge, faith and the supernatural?`,true)],
'frankenstein':[
section(24,'Volume I, Letters I–III',`
What seems to matter more to Walton at the beginning: discovery or being remembered?
Why does Walton write to his sister instead of keeping these thoughts to himself?
How does the Arctic setting make Walton's dream feel both admirable and precarious?
What sort of friend does Walton hope to find, and why might he need one?
Would you join Walton's expedition? Which part of his ambition would concern you?
What does his confidence reveal about the difference between preparation and experience?
How does being invited into private letters shape your trust in the storyteller?`),
section(76,'Volume I, Chapters I–V',`
What does Victor's childhood tell us about the origins of his curiosity?
How do his changing teachers help shape his ideas about knowledge?
Why does Victor keep his work secret rather than seek a friend's advice?
What differences do you see between his imagined achievement and his reaction when it succeeds?
What obligation does Victor have toward a life he has deliberately brought into being?
How does Clerval's arrival contrast with Victor's isolation?
Which early decision might you have encouraged Victor to reconsider before he began his experiment?`),
section(108,'Volume I, Chapters VI–VII; Volume II, Chapter I',`
What makes Victor's homecoming so different from the one he anticipated?
Why is Justine's situation a particularly difficult test of Victor's responsibility?
How much power does Victor have to change events by speaking honestly at this point?
What does Elizabeth's reaction to injustice reveal about her character?
Why does the beautiful mountain scenery offer Victor only limited comfort?
When does guilt become useful, and when does it prevent a person from helping?
How does the book make suffering within a family feel different from fear within a laboratory?`),
section(168,'Volume II, Chapters II–VIII',`
What does hearing the creature's own voice change about the way you see him?
How does observing the cottagers teach him things that isolation could not?
What is the difference between being able to speak and being accepted as a person?
Why is the encounter with the blind father such a revealing moment?
How does learning about human history affect the creature's view of himself?
What examples of kindness complicate his account of human cruelty?
Does understanding the creature's suffering change how you judge the choices he makes?`),
section(222,'Volume II, Chapter IX; Volume III, Chapters I–IV',`
What are the strongest arguments Victor and the creature make about a companion?
Which responsibility should Victor weigh most seriously when contemplating a second creation?
Why does travelling with Clerval not bring Victor back to his earlier sense of wonder?
What does Victor's refusal reveal about fear of the consequences of invention?
How does secrecy harm people who were never part of Victor's experiment?
What effect does Henry's fate have on your view of the conflict?
Does the creature's idea of justice look different from Victor's at this point?`),
section(267,'Complete book',`
Why does Shelley return to Walton's expedition after Victor's story concludes?
What does the creature's final account change about your judgment of him?
How did your sympathies move between Victor and his creation as the book progressed?
What lasting difference does Walton's final decision make to the novel's treatment of ambition?
Who takes responsibility for their own decisions, and who tries to escape it?
What might have changed if Victor had treated creation as a relationship rather than an achievement?
Which warning in the novel feels most relevant to invention and technology today?`,true)],
'dorian-gray':[
section(13,'Chapter I',`
How do the smells, light and objects in Basil's studio affect your expectations?
Why might Basil feel that a portrait reveals as much about its painter as its sitter?
How does Lord Henry's playful conversation differ from Basil's sincerity?
What does Basil's reluctance to exhibit his work suggest about art and privacy?
What seems attractive about Lord Henry's opinions, and what makes you cautious?
Which of the two men seems to listen more carefully to other people?
What does the opening invite us to think about beauty before Dorian even speaks?`),
section(40,'Chapters II–IV',`
Why does Dorian begin to see his youth differently after speaking to Lord Henry?
What would you say to someone who feared growing older as much as Dorian does?
How does the finished portrait change the relationship between artist and sitter?
What is the difference between giving someone new ideas and controlling their choices?
How does Dorian's description of Sibyl Vane reveal the sort of beauty he values?
Why does Lord Henry seem to enjoy observing the effect of his words?
Which character would you trust to give Dorian honest advice at this point?`),
section(68,'Chapters V–VIII',`
How do Sibyl's hopes differ from Dorian's expectations of her?
What does Dorian's response to Sibyl's performance tell us about his idea of love?
Why is it significant that the portrait's change is private?
What does Lord Henry offer Dorian instead of encouraging him to confront his remorse?
How does Basil's concern contrast with Lord Henry's attitude?
What does Dorian's treatment of Sibyl tell us about seeing a person as a role rather than as herself?
What choice could Dorian have made when he first noticed the change in his portrait?`),
section(98,'Chapters IX–XIII',`
What does the hidden room suggest about the difference between concealment and freedom?
How does the yellow book shape Dorian's idea of a desirable life?
What do the collections of beautiful objects tell us about Dorian's priorities?
Why does Basil feel compelled to confront Dorian about the rumours?
How does the portrait become a record of decisions rather than merely a work of art?
What does the confrontation between Dorian and Basil reveal about the cost of self-deception?
When Dorian discovers something unpleasant about himself, what pattern do you notice in his response?`),
section(129,'Chapters XIV–XVIII',`
Why is Alan Campbell's involvement especially troubling in a story about keeping secrets?
Does Dorian's ability to remain composed at dinner make him more frightening or more pitiable?
What does the opium den add to the novel's contrast between appearance and reality?
How does the encounter with James Vane expose weaknesses in Dorian's usual protections?
What changes when a character who usually treats life as a game begins to feel afraid?
How do ordinary social conversations help conceal the damage beneath them?
Does Dorian's relief after the hunting incident look like remorse, escape or something else?`),
section(137,'Complete book',`
What does Dorian's final attempt to change himself reveal about his motives?
Why does the ending bring the portrait and its sitter back into a single moral reckoning?
How did Wilde gradually change the meaning of beauty across the novel?
Does Lord Henry bear any responsibility for Dorian's choices, and where would you draw the line?
Which character understands Dorian most clearly by the end?
How might the book's discussion of art challenge a simple lesson about vanity?
What part of the ending made you look back differently at the opening conversation in Basil's studio?`,true)],
'peter-pan':[
section(9,'Chapter 1',`
What does the narrator's voice make you feel about growing up?
How do imagination and ordinary household life sit side by side in the Darling family?
What did Mrs Darling's curiosity about Peter reveal about her feelings as a mother?
Why is it funny that Nana takes her responsibilities so seriously?
What kind of childhood does the opening invite us to imagine?
Which little detail of the nursery felt most magical despite being ordinary?
What makes Peter interesting to Wendy before she really knows him?`),
section(30,'Chapters 2–4',`
Why does Peter react so strongly when he cannot manage his shadow?
What might Wendy's willingness to help Peter tell us about her?
How does Tinker Bell make friendship and jealousy feel complicated?
What makes the invitation to Neverland tempting despite its uncertainties?
Why do the children need not only fairy dust but also a particular kind of thought?
How does flying change from a wonderful discovery into something tiring or difficult?
What would you miss most about home if you flew away with the children?`),
section(55,'Chapters 5–8',`
How does the island feel different once the children arrive rather than imagine it?
Why might the Lost Boys want a little house for Wendy?
What does Peter's underground home reveal about what he considers important?
How does Hook's fear complicate his reputation as a villain?
What makes the mermaids' treatment of Wendy so different from her expectations?
Which of the island's rules would you find hardest to understand?
What did the lagoon episode teach you about the difference between adventure and being safe?`),
section(71,'Chapters 9–12',`
What makes the Never Bird's response to Peter surprising or moving?
How do Wendy and the Lost Boys imitate a family in their own way?
Why is Wendy's story about parents so important to the children?
Does Peter seem more afraid of leaving Neverland or of belonging somewhere?
What does the growing disagreement about returning home tell us about different kinds of happiness?
How do the children's games sometimes make it difficult to recognize real danger?
What do you think Wendy learns about the responsibilities of caring for others?`),
section(92,'Chapters 13–16',`
Why is belief so important in Tinker Bell's moment of danger?
What does Peter's confrontation with Hook reveal about the two rivals?
How does Hook's concern with good form affect your understanding of his character?
What do the children learn about loyalty aboard the pirate ship?
Why might Peter find the decision about returning home difficult even after the adventure?
How do Mr and Mrs Darling respond to their children's absence?
What makes the return to the nursery feel different from the original departure?`),
section(99,'Complete book',`
How does Wendy's eventual adulthood change the meaning of Neverland?
What is both wonderful and lonely about Peter's refusal to grow up?
Why does the story return to the idea of another generation of children?
Which character changes most because of the adventure?
How does the book invite us to keep imagination without remaining a child forever?
What is the difference between remembering childhood and trying to live in it permanently?
If you could bring one quality of Neverland into ordinary life, what would you keep?`,true)],
'divine-comedy':[
section(16,'Inferno, Cantos I–II',`
What does Dante's dark wood represent to you beyond a frightening place?
Why is being lost such an effective starting point for a journey of understanding?
How does Virgil's appearance affect Dante's courage?
What does Dante's hesitation tell us about accepting a difficult task?
Why might it matter that help reaches Dante through the concern of others?
Which feature of the landscape seems to represent a feeling rather than a physical obstacle?
What would you hope a trustworthy guide could offer when you feel overwhelmed?`),
section(54,'Inferno, Cantos III–XII',`
Why does Dante imagine different moral choices as different landscapes?
How does the account of Francesca complicate the reader's feelings about judgment?
What does Virgil teach Dante about distinguishing pity from understanding?
What do the souls' explanations reveal about how people understand their own choices?
How does Dante's conversation with the poets in Limbo raise questions about virtue?
What is the effect of gates, crossings and rivers on the pace of the journey?
Which image in these circles tells you most clearly how Dante connects behaviour with consequence?`),
section(141,'Complete Inferno',`
Why are deception and betrayal placed deeper in Dante's moral world than some violent acts?
What does Ulysses' account reveal about the danger of seeking knowledge without restraint?
How does the ice near the bottom alter your expectations of the underworld?
What does the encounter with Count Ugolino make you consider about storytelling and sympathy?
Why must Dante and Virgil change their direction in the final part of the descent?
How does the idea of seeing the stars again affect the tone of the poem?
What has Dante learned about the limits of pity by the end of Inferno?`),
section(274,'Complete Purgatorio',`
How does the atmosphere of the mountain differ from the underworld?
Why is movement upward such a powerful image for moral change?
What is the difference between the suffering of souls in Purgatorio and those in Inferno?
How does the removal of marks from Dante's forehead make gradual change visible?
What does the encounter with Statius suggest about influence across generations?
Why is it important that Virgil's guidance cannot take Dante everywhere?
What kind of self-knowledge does Beatrice demand that Dante could not acquire by himself?`),
section(375,'Paradiso, through Canto XXV',`
How does Dante use light to describe things that ordinary language struggles to express?
What does the encounter with Piccarda teach him about contentment?
How does Beatrice's role as guide differ from Virgil's?
What does meeting his ancestor Cacciaguida reveal about exile and belonging?
Why might the conversation about the stars ask readers to connect wonder with understanding?
How does the testing of faith and hope change the nature of Dante's journey?
How does Dante's growing understanding affect the way he responds to his guides?`),
section(409,'Complete book',`
What differences between the three realms became clearest after completing the journey?
Why might the final vision strain the limits of Dante's ability to describe what he experienced?
How has the traveller's relationship to his guides changed since the dark wood?
What makes love more than an emotion in the poem's concluding vision?
Which exchange between Dante and another soul most changed your thinking?
What does the journey teach about the relationship between justice, freedom and compassion?
How would you describe the poem's movement from fear to understanding in your own words?`,true)],
'time-machine':[
section(8,'Chapter 1, Introduction',`
What makes the Time Traveller's discussion of dimensions seem plausible or implausible?
How do the guests' professions and personalities affect their reactions?
Why might Wells begin an adventure with a conversation rather than with the journey itself?
What is the difference between explaining an idea and proving it?
Would you need to see a demonstration before accepting the Time Traveller's reasoning?
How does the polite dinner setting make the extraordinary idea feel closer to everyday life?
What question would you ask the inventor before he built a larger machine?`),
section(18,'Chapters 2–4',`
How does the small model help the Time Traveller make his argument?
Why do the guests struggle to decide what happened to the model?
How does the Traveller's appearance at dinner prepare us for his story?
What do the physical sensations of time travel add to the idea of moving through time?
What does the first sight of the distant future suggest about changes in familiar places?
Which aspect of his narration makes the extraordinary experience feel believable?
What would be your first instinct on arriving in an unfamiliar future: observe, hide or explore?`),
section(29,'Chapters 5–7',`
What does the Traveller initially admire about the people he meets?
What assumptions lead him toward his first explanation of their society?
How does the landscape challenge the idea that progress always means development?
Which details make the apparent simplicity of the Eloi both pleasant and unsettling?
Why does discovering the missing machine change the emotional stakes of the story?
What makes the White Sphinx such an effective feature of the setting?
How do his fears affect the way he interprets the world around him?`),
section(42,'Chapters 8–10',`
How does the friendship with Weena alter the Traveller's experience?
What does the contrast between life above and below ground suggest about society?
Why does the Traveller revise his earlier ideas rather than simply abandon them?
How does darkness change his understanding of the Eloi and Morlocks?
What does his latest theory say about the consequences of dividing people by their work?
How much of the Traveller's interpretation do you think comes from evidence rather than prejudice?
When confronted with something frightening, how does he try to explain its place in history?`),
section(55,'Chapters 11–14',`
What does the ruined museum suggest about the fate of human knowledge?
Why is the Traveller's search for useful objects in the museum so urgent?
How does the forest episode alter the way you understand the dangers of the future?
What is the effect of the sudden change in pace at the White Sphinx?
How does the even more distant future differ from the Traveller's earlier expectations?
What do the strange creatures and changing sun reveal about the scale of time?
Does the Traveller's inventiveness help him understand every problem, or merely survive some of them?`),
section(59,'Complete book',`
Why does Wells leave the Time Traveller's later whereabouts uncertain?
What do Weena's flowers contribute to the storyteller's final reflection?
How does the dinner narrator's perspective shape your confidence in the tale?
What does the novel suggest progress can achieve, and what can it fail to prevent?
How has your impression of the Traveller changed from his first explanation to the end?
Which prediction about the future matters most as a warning rather than a scientific claim?
What small kindness survives in the imagination even after the enormous changes the story describes?`,true)],
'common-sense':[
section(3,'Introduction and Origin of Government',`
Why does Paine begin by asking readers to question habits they take for granted?
What difference does he draw between society and government?
Do you agree that people can cooperate because they need one another?
Why does he imagine government arising from ordinary community life?
How do simple examples help Paine explain an abstract political question?
Which argument in the opening seems intended for a reader who has never studied politics?
What does Paine mean by judging a practice rather than trusting its long history?`),
section(8,'Of Monarchy and Hereditary Succession',`
What is Paine's strongest reason for doubting that a ruler should inherit political power?
How does he challenge the idea that age or tradition automatically grants legitimacy?
Why does he bring historical and religious arguments into the same discussion?
How does satire work alongside reasoning in his treatment of monarchy?
What is the difference between the qualities of one ruler and the design of a system?
What would a defender of hereditary kingship say in reply?
How would you test whether an institution actually serves the people it claims to protect?`),
section(16,'Thoughts on the Present State of American Affairs',`
Why does Paine reject the argument that Britain will always protect the colonies?
How does he challenge the language of Britain as a parent country?
What does he suggest is the political cost of postponing a difficult decision?
Which part of his argument is based on practical circumstances, and which on principle?
How does Paine use distance and geography to strengthen the case for independence?
What responsibilities would a newly self-governing community have to its people?
Which of Paine's proposals seems designed to reassure readers worried about disorder?`),
section(22,'Of the Present Ability of America',`
Why does Paine discuss money and ships as part of a political argument?
How does he respond to fears that the colonies lack the resources for independence?
What is the difference between an inspiring goal and a feasible one in his reasoning?
Why does Paine think the timing of independence matters?
How does he describe unity as something that must be built rather than simply declared?
What sort of evidence would you want before accepting his judgment about practical ability?
How does Paine connect the needs of his own generation to those of later generations?`),
section(25,'Appendix, opening pages',`
How does the appendix respond to the changing political circumstances around the pamphlet?
What does Paine gain by addressing his opponents directly?
Which appeal in the appendix strikes you as more emotional than logical?
Why is the distinction between a people and the actions of a government important here?
How does printing a new edition allow a political writer to respond to developments?
What would a fair debate between Paine and one of his critics sound like?
Which earlier claim does the tone of the appendix make you reconsider?`),
section(26,'Complete pamphlet',`
What is the central principle behind Paine's many separate arguments?
Which of his arguments depends most on its historical moment, and which travels beyond it?
How does his direct language help a pamphlet reach a wider audience?
What question about representative government does Paine answer well, and what remains difficult?
How should a reader weigh Paine's persuasive certainty against possible opposing evidence?
What can the pamphlet teach about the difference between a revolution and building institutions afterward?
What conclusion of your own did reading the full argument encourage you to examine?`,true)],
'secret-garden':[
section(7,'Chapter 1',`
Why is Mary so difficult for the people around her to understand at the beginning?
What does her isolation suggest about the difference between having company and being cared for?
How does the way adults speak to Mary affect her behaviour?
What is your first impression of the unfamiliar world around her?
Why might a storyteller begin with a child who is not especially likeable?
What detail suggests that Mary has not yet learned to think much about other people's needs?
What would help a lonely child feel safe enough to begin changing?`),
section(33,'Chapters 2–6',`
How does the moor differ from the world Mary knew before?
What makes Martha's manner of talking to Mary so unusual for her?
Why does hearing about the garden stimulate Mary's curiosity?
What does the mysterious cry in the corridor reveal about the house?
How does Mary react when she is expected to do things for herself?
What changes as she spends more time outdoors?
What does the way the adults discuss Mr Craven tell Mary about grief?`),
section(65,'Chapters 7–12',`
Why does the robin matter to Mary beyond helping her find something?
What makes the key feel like a discovery Mary has earned?
How does seeing the neglected garden change Mary's attention to small living things?
What is different about Dickon's relationship to animals compared with Mary's?
Why is Mary finally willing to ask for a little bit of earth?
How does a shared secret change the way Mary treats Dickon?
What do plants in the garden teach Mary about patience?`),
section(95,'Chapters 13–17',`
How does Mary's first meeting with Colin remind you of her own earlier behaviour?
Why does Colin expect both attention and disappointment from the people around him?
What makes Mary's willingness to disagree with Colin different from the adults' responses?
What does Dickon's response to Colin teach us about treating someone with respect?
Why is hearing stories about ordinary outdoor life so important to Colin?
How does Mary's change affect her ability to help another person?
What does the tantrum reveal about the difference between fear and anger?`),
section(137,'Chapters 18–25',`
How does Colin's attitude change as he spends time in the garden?
What is the meaning of Colin's enthusiasm for standing and moving?
How do Mary, Dickon and Colin encourage one another without controlling every choice?
What does Ben Weatherstaff's role reveal about the garden's place in people's memories?
What do the children mean by magic, and how is that connected to ordinary care?
Why might the children want to keep the improvements secret for a while?
How does the restoration of the garden mirror changes in the people tending it?`),
section(150,'Complete book',`
What does Mr Craven's return mean to the story's understanding of grief?
What transformation did you find most moving: Mary's, Colin's, the garden's or someone else's?
Why is the garden a shared place by the end rather than Mary's possession?
How does the book balance imagination and the practical work that makes life flourish?
What does the ending suggest about letting other people surprise us?
Which adult and which child learn something from one another by the conclusion?
What small habit inspired by the garden would you want to bring into your own life?`,true)],
'romeo-juliet':[
section(15,'Act I, Scene I',`
How does a public quarrel introduce the idea of a private disagreement becoming a city's problem?
What do you learn about Benvolio from his efforts to stop the fight?
What does Tybalt's response tell you about the meaning of honour in Verona?
Why might the Prince's intervention matter to both families?
What do Romeo's first conversations about love reveal about his expectations?
How does Shakespeare use contrasting moods to move from the street quarrel to Romeo's feelings?
What might help people step outside a feud they have inherited rather than chosen?`),
section(32,'Act I',`
How does Juliet's response to the discussion of marriage differ from her mother's expectations?
What does the Nurse's humour tell us about her place in Juliet's life?
What does Mercutio's speech about dreams add to our idea of him?
Why is a masked celebration such a powerful setting for two people to meet?
How does Romeo's language change when he first speaks to Juliet?
What do Capulet and Tybalt disagree about during the party?
How does learning each other's family name affect the meaning of the lovers' first encounter?`),
section(55,'Act II',`
Why is the garden such a significant place for Romeo and Juliet to speak privately?
How does Juliet question the power of a family name?
What makes Friar Lawrence both a hopeful and a cautious figure?
How does Mercutio's attitude toward love differ from Romeo's?
Why does the Nurse matter as a messenger rather than merely a witness?
Does the lovers' urgency seem romantic, worrying, or both?
What does the secret marriage reveal about the gap between public rules and private choices?`),
section(82,'Act III',`
What choices turn the street confrontation into something more serious?
How does Mercutio's relationship with Romeo make the consequences of the fight especially painful?
Why is Juliet pulled between different kinds of loyalty after the news of Tybalt?
How does banishment change Romeo's sense of what matters?
What does the departure at dawn reveal about the contrast between day and night?
How do Juliet's parents react when she does not follow their plans?
Who in this act has a chance to slow the events down, and what stops them?`),
section(98,'Act IV',`
Why does Juliet struggle to find someone who will listen to what she actually wants?
What does Friar Lawrence's plan reveal about his willingness to take risks?
How does Juliet's private speech before taking the potion affect your view of her courage?
How does the household's preparation for a wedding change into something very different?
Why does Shakespeare place a comic exchange near scenes of deep distress?
What different meanings does obedience have for the adults and for Juliet in this act?
How could better communication have changed the situation before the plan was put into motion?`),
section(113,'Complete play',`
What effect does the undelivered message have on your understanding of the ending?
Why does the feud finally end only after the tragedy?
Did the last scene make you see the role of chance differently from the role of choice?
What does Shakespeare suggest about adult responsibility when young people have few options?
Which earlier moment now seems like a possibility for a different ending?
How do light and darkness change their meanings across the complete play?
What could the people of Verona learn about resolving conflict rather than passing it to their children?`,true)],
'inferno-dore':[
section(17,'Canto I',`
What does Doré's treatment of scale make the traveller's situation feel like?
What do the woodland shadows contribute to the sense of being lost?
How does seeing the landscape in an illustration change your reading of its description?
Why do the animals near the path seem important even before we interpret them?
Which detail of the illustrated opening suggests hope as well as fear?
How does the appearance of Virgil change the mood of the scene?
Would you interpret the first canto differently if you encountered the picture before the verse?`),
section(72,'Cantos II–VI',`
How does the image of a threshold or gate affect your sense of entering another world?
What do the figures who gather near the river suggest about waiting and uncertainty?
How do the illustrations give an impression of a crowd without making each soul identical?
Why is Francesca's account powerful even within a landscape of punishment?
What does light in the scenes of Limbo suggest to you?
How might a picture of a great wind convey an emotion without words?
Where do you think the translator's language and the artist's visual choices complement one another?`),
section(132,'Cantos VII–XII',`
What does the contrast between heavy objects and struggling figures tell you about desire?
How does Doré depict distance to make the traveller seem small?
What impression does the city of Dis make compared with earlier scenes?
How do the postures of the people Dante encounters reveal their attitudes?
What is the difference between reading an explanation of the circles and picturing their arrangement?
Which visual detail helps you understand the danger of the landscape most clearly?
How does Virgil's guidance matter when the images appear overwhelming?`),
section(202,'Cantos XIII–XX',`
Why are transformed forms, such as the trees in Canto XIII, especially striking in a visual edition?
How does the contrast between stone, sand and water make the moral geography clearer?
What does the strange form of Geryon communicate before its meaning is explained?
How does the descent on Geryon change the scale and movement of the journey?
What do the structured ditches suggest about the order beneath the apparent chaos?
How does direction matter in the description of the false diviners?
Which illustration in these cantos best conveys a moral idea through shape rather than facial expression?`),
section(330,'Cantos XXI–XXXIII',`
How does the illustration of the demons make their threats feel different from human ones?
What makes Ulysses' story resonate even when he is represented through flame?
How does the sense of falling or descending change in the later illustrations?
What do the giants contribute to the feeling of reaching a deeper, stranger place?
How does the change to ice affect both the visual palette you imagine and the emotional atmosphere?
What does Count Ugolino's story reveal about the limits of judging someone from an image alone?
Why might Doré's use of darkness give more force to the passages where a face or gesture can be seen?`),
section(339,'Complete illustrated Inferno',`
What was the effect of seeing the underworld's last landscape after imagining it throughout the descent?
How does the final act of climbing alter the movement depicted in earlier illustrations?
Why does the sight of the stars matter so much after the imagery of darkness?
Which illustration most helped you understand a difficult passage in Cary's translation?
Where did your imagined picture differ from Doré's, and what did that difference teach you?
How do the final pages invite reflection on whether punishment can be understood through compassion?
What would you tell a new reader about experiencing this poem through both words and images?`,true)]
};

export const LIBRARY_DISCUSSION_QUESTIONS=Object.freeze(Object.fromEntries(
 Object.entries(groups).map(([book,sections])=>[book,Object.freeze(sections.flatMap((group,i)=>group.questions.map((text,j)=>Object.freeze({
  id:book+':'+(i+1)+':'+(j+1),book,minPage:group.minPage,through:group.through,finished:group.finished,text
 }))))])
));
export function eligibleLibraryQuestions(book,progress){
 const page=Number.isInteger(progress?.page)?progress.page:0;
 return (LIBRARY_DISCUSSION_QUESTIONS[book]||[]).filter(q=>progress?.finished===true||!q.finished&&page>=q.minPage);
}
