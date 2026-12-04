import { expect, test } from '../../../src/fixtures';
import { TIMEOUTS } from '../../../src/config';
import {
  createLibraryBlock,
  fetchLibraryBlock,
  fetchLibraryBlockOlx,
  listLibraryBlocks,
  setLibraryBlockOlx,
  type LibraryBlock,
} from '../../../src/api';
import { LIBRARY_TAGS, authorTextBlock, label } from './helpers';

/**
 * The block editors over a v2 content library: creating a Problem component
 * (one block, carrying what was typed), an existing component's editor opening
 * on its saved title and content with a header rename that is saved, and an
 * editor opened after another holding nothing of the first.
 *
 * Existing components are reached through their card's menu ("Edit"): a card
 * click does not open the component sidebar on every target. The library API
 * (`/api/libraries/v2/`) decides what was saved. Creating Text and Video
 * components (one block each) is `components.spec.ts`'s.
 */
test.describe('Content library block editors', { tag: ['@regression', ...LIBRARY_TAGS] }, () => {
  test.describe.configure({ timeout: TIMEOUTS.contentTest });

  test('creates a problem component: one block, carrying the typed question and answers', async ({
    page,
    config,
    studioAuthorSession,
    authoringLibrary,
    libraryPage,
    studioProblemEditor,
  }, testInfo) => {
    void studioAuthorSession;
    const question = label('question', testInfo.testId);
    const right = label('right', testInfo.testId);
    const wrong = label('wrong', testInfo.testId);
    await libraryPage.goto(authoringLibrary.id);
    await libraryPage.openAddContent();
    await libraryPage.addComponent('problem');

    await studioProblemEditor.chooseType('multiplechoiceresponse');
    await studioProblemEditor.setQuestion(question);
    await studioProblemEditor.setAnswer('A', wrong, 'rich');
    await studioProblemEditor.setAnswer('B', right, 'rich');
    await studioProblemEditor.markCorrect('B');
    const created = (await (await libraryPage.saveNewComponent()).json()) as LibraryBlock;
    expect(created.block_type).toBe('problem');

    // The editor writes the content in a follow-up call; read it back.
    await expect
      .poll(() => fetchLibraryBlockOlx(page.request, config, created.id), {
        timeout: TIMEOUTS.contentWrite,
      })
      .toContain(question);
    const olx = await fetchLibraryBlockOlx(page.request, config, created.id);
    expect(olx).toContain(wrong);
    expect(olx).toMatch(new RegExp(`<choice correct="true">\\s*(<[^>]+>\\s*)*${right}`));
    // Exactly one component: the first save created it, the content write did not add another.
    const blocks = await listLibraryBlocks(page.request, config, authoringLibrary.id);
    expect(blocks.results.map((b) => b.id)).toEqual([created.id]);
  });

  test("a component's editor opens on its saved title and content, and a new title is saved", async ({
    page,
    config,
    studioAuthorSession,
    authoringLibrary,
    libraryPage,
    studioTextEditor,
  }, testInfo) => {
    void studioAuthorSession;
    const title = label('title', testInfo.testId);
    const body = label('body', testInfo.testId);
    const block = await authorTextBlock(page.request, config, authoringLibrary.id, title, body);
    const renamed = `${title} renamed`;

    await libraryPage.goto(authoringLibrary.id, 'components');
    await libraryPage.cardFor(title).first().waitFor({ timeout: TIMEOUTS.librarySearch });
    await libraryPage.editCard(title);
    await expect(studioTextEditor.title).toHaveAttribute('title', title);
    await expect(studioTextEditor.content).toContainText(body);

    await studioTextEditor.rename(renamed);
    expect((await libraryPage.saveEditor()).ok()).toBe(true);
    await expect
      .poll(async () => (await fetchLibraryBlock(page.request, config, block.id)).display_name, {
        timeout: TIMEOUTS.contentWrite,
      })
      .toBe(renamed);
    expect(await fetchLibraryBlockOlx(page.request, config, block.id)).toContain(body);
  });

  test('an editor opened after another shows nothing of the first', async ({
    page,
    config,
    studioAuthorSession,
    authoringLibrary,
    libraryPage,
    studioProblemEditor,
    studioTextEditor,
  }, testInfo) => {
    void studioAuthorSession;
    const request = page.request;
    const problemTitle = label('problem', testInfo.testId);
    const question = label('question', testInfo.testId);
    const problem = await createLibraryBlock(request, config, authoringLibrary.id, {
      blockType: 'problem',
    });
    await setLibraryBlockOlx(
      request,
      config,
      problem.id,
      `<problem display_name="${problemTitle}"><multiplechoiceresponse><label>${question}</label>` +
        `<choicegroup type="MultipleChoice"><choice correct="true">E2E yes</choice>` +
        `<choice correct="false">E2E no</choice></choicegroup></multiplechoiceresponse></problem>`,
    );
    const textTitle = label('text', testInfo.testId);
    const textBody = label('text body', testInfo.testId);
    await authorTextBlock(request, config, authoringLibrary.id, textTitle, textBody);
    const unsaved = label('unsaved', testInfo.testId);

    await libraryPage.goto(authoringLibrary.id, 'components');
    await libraryPage.cardFor(problemTitle).first().waitFor({ timeout: TIMEOUTS.librarySearch });
    await libraryPage.cardFor(textTitle).first().waitFor({ timeout: TIMEOUTS.librarySearch });

    // The problem, edited and then discarded.
    await libraryPage.editCard(problemTitle);
    await expect(studioProblemEditor.title).toHaveAttribute('title', problemTitle);
    await expect(studioProblemEditor.question).toContainText(question);
    await studioProblemEditor.addHint(unsaved);
    await libraryPage.cancelEditor();
    await libraryPage.discardEditor();

    // The text component: its own title and body, and nothing to discard.
    await libraryPage.editCard(textTitle);
    await expect(studioTextEditor.title).toHaveAttribute('title', textTitle);
    await expect(studioTextEditor.content).toContainText(textBody);
    await expect(studioTextEditor.content).not.toContainText(question);
    expect(await studioTextEditor.cancelAndReport()).toBe('closed');

    // Back to the problem: as saved, without the discarded hint.
    await libraryPage.editCard(problemTitle);
    await expect(studioProblemEditor.title).toHaveAttribute('title', problemTitle);
    await expect(studioProblemEditor.question).toContainText(question);
    await expect(studioProblemEditor.hints).toHaveCount(0);
    expect(await studioProblemEditor.cancelAndReport()).toBe('closed');
    expect(await fetchLibraryBlockOlx(request, config, problem.id)).not.toContain(unsaved);
  });
});
