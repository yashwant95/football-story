import 'package:flutter_test/flutter_test.dart';
import 'package:episode_football/main.dart';
import 'package:episode_football/models/story_models.dart';

void main() {
  testWidgets('KickoffChaptersApp renders home header', (WidgetTester tester) async {
    await tester.pumpWidget(const KickoffChaptersApp());
    expect(find.text('KICKOFF CHAPTERS'), findsOneWidget);
    expect(find.text('Interactive Football Stories'), findsOneWidget);
  });

  test('StoryModel and SceneNodeModel parse dynamic API payloads cleanly', () {
    final story = StoryModel.fromJson({
      '_id': 's1',
      'title': 'The Next No. 9',
      'slug': 'the-next-no-9',
      'subtitle': 'Road to Wembley',
      'genre': 'Football Drama',
      'isPublished': true,
      'chapterCount': 3,
      'protagonistConfig': {
        'defaultName': 'Alex Hunter',
        'defaultJerseyNumber': 9,
        'clubName': 'Northbridge United',
      },
    });
    expect(story.title, 'The Next No. 9');
    expect(story.defaultJerseyNumber, 9);
    expect(story.chapterCount, 3);

    final node = SceneNodeModel.fromJson({
      '_id': 'n1',
      'nodeKey': 'c1_n5',
      'type': 'choice',
      'text': 'What do you do?',
      'choices': [
        {
          'choiceId': 'shoot',
          'label': 'Top corner curler',
          'isPremium': true,
          'diamondCost': 15,
          'nextNodeKey': 'c1_n6',
          'statEffects': {'form': 15},
        }
      ],
    });
    expect(node.type, 'choice');
    expect(node.choices.length, 1);
    expect(node.choices.first.diamondCost, 15);
    expect(node.choices.first.statEffects['form'], 15);
  });
}
