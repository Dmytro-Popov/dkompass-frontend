import { useTranslation } from 'react-i18next';

export interface IntakeAnswers {
  scheduled: string | null; // 'yes' | 'no'
  when: string | null; // 'soon' | 'week' | 'later' (optional)
  initiator: string | null; // 'self' | 'office' (optional)
  need: string | null; // 'expect' | 'roleplay' | 'vocab' | 'all'
  topic: string;
}

export const EMPTY_INTAKE: IntakeAnswers = {
  scheduled: null,
  when: null,
  initiator: null,
  need: null,
  topic: '',
};

export function isIntakeComplete(answers: IntakeAnswers): boolean {
  // The date and who started the appointment are optional.
  return answers.scheduled !== null && answers.need !== null;
}

interface Option {
  key: string;
  label: string;
}

// Options and the text of the first message live in one place, so the
// buttons and the message always use the same words.
export function useIntake() {
  const { t } = useTranslation();

  const scheduledOptions: Option[] = [
    { key: 'yes', label: t('trainer.intake.scheduledYes') },
    { key: 'no', label: t('trainer.intake.scheduledNo') },
  ];
  const whenOptions: Option[] = [
    { key: 'soon', label: t('trainer.intake.whenSoon') },
    { key: 'week', label: t('trainer.intake.whenWeek') },
    { key: 'later', label: t('trainer.intake.whenLater') },
  ];
  const initiatorOptions: Option[] = [
    { key: 'self', label: t('trainer.intake.initiatorSelf') },
    { key: 'office', label: t('trainer.intake.initiatorOffice') },
  ];
  const needOptions: Option[] = [
    { key: 'expect', label: t('trainer.intake.needExpect') },
    { key: 'roleplay', label: t('trainer.intake.needRoleplay') },
    { key: 'vocab', label: t('trainer.intake.needVocab') },
    { key: 'all', label: t('trainer.intake.needAll') },
  ];

  function labelOf(options: Option[], key: string | null): string {
    return options.find((option) => option.key === key)?.label ?? '';
  }

  // The answers become the first user message of the chat.
  function buildMessage(answers: IntakeAnswers): string {
    const parts = [
      `${t('trainer.intake.summaryScheduled')}: ${labelOf(scheduledOptions, answers.scheduled)}`,
    ];
    if (answers.scheduled === 'yes' && answers.when) {
      parts.push(
        `${t('trainer.intake.summaryWhen')}: ${labelOf(whenOptions, answers.when)}`,
      );
    }
    if (answers.scheduled === 'yes' && answers.initiator) {
      parts.push(
        `${t('trainer.intake.summaryInitiator')}: ${labelOf(initiatorOptions, answers.initiator)}`,
      );
    }
    parts.push(
      `${t('trainer.intake.summaryNeed')}: ${labelOf(needOptions, answers.need)}`,
    );
    if (answers.topic.trim()) {
      parts.push(`${t('trainer.intake.summaryTopic')}: ${answers.topic.trim()}`);
    }
    return `${parts.join('. ')}.`;
  }

  return { scheduledOptions, whenOptions, initiatorOptions, needOptions, buildMessage };
}

interface ChipsProps {
  question: string;
  options: Option[];
  selected: string | null;
  onSelect: (key: string) => void;
  disabled: boolean;
}

function Chips({ question, options, selected, onSelect, disabled }: ChipsProps) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold text-emerald-ink">{question}</p>
      <div role="group" aria-label={question} className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isSelected = option.key === selected;
          return (
            <button
              key={option.key}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              onClick={() => onSelect(option.key)}
              className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${
                isSelected
                  ? 'border-teal-ink bg-teal-ink text-surface'
                  : 'border-teal-ink/20 bg-surface text-teal-ink hover:border-teal-ink/40'
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface TrainerIntakeProps {
  value: IntakeAnswers;
  onChange: (next: IntakeAnswers) => void;
  onStart: () => void;
  onSkip: () => void;
  disabled: boolean;
}

export function TrainerIntake({
  value,
  onChange,
  disabled,
}: Pick<TrainerIntakeProps, 'value' | 'onChange' | 'disabled'>) {
  const { t } = useTranslation();
  const { scheduledOptions, whenOptions, initiatorOptions, needOptions } =
    useIntake();

  return (
    <div className="space-y-4 rounded-2xl border border-teal-ink/10 bg-background-soft/70 p-4">
      <Chips
        question={t('trainer.intake.scheduledQuestion')}
        options={scheduledOptions}
        selected={value.scheduled}
        disabled={disabled}
        onSelect={(key) =>
          onChange({
            ...value,
            scheduled: key,
            when: key === 'yes' ? value.when : null,
            initiator: key === 'yes' ? value.initiator : null,
          })
        }
      />

      {value.scheduled === 'yes' && (
        <Chips
          question={t('trainer.intake.whenQuestion')}
          options={whenOptions}
          selected={value.when}
          disabled={disabled}
          onSelect={(key) => onChange({ ...value, when: key })}
        />
      )}

      {value.scheduled === 'yes' && (
        <Chips
          question={t('trainer.intake.initiatorQuestion')}
          options={initiatorOptions}
          selected={value.initiator}
          disabled={disabled}
          onSelect={(key) => onChange({ ...value, initiator: key })}
        />
      )}

      <Chips
        question={t('trainer.intake.needQuestion')}
        options={needOptions}
        selected={value.need}
        disabled={disabled}
        onSelect={(key) => onChange({ ...value, need: key })}
      />
    </div>
  );
}

// The last part of the questions (topic + start) is pinned to the bottom of the chat,
// where the message field is later.
export function TrainerIntakeFooter({
  value,
  onChange,
  onStart,
  onSkip,
  disabled,
}: TrainerIntakeProps) {
  const { t } = useTranslation();

  return (
    <div className="shrink-0 space-y-3 px-5 py-3 sm:px-6">
    <div>
      <label
        htmlFor="trainer-topic"
        className="mb-2 block text-sm font-semibold text-emerald-ink"
      >
        {t('trainer.intake.topicQuestion')}
      </label>
      <input
        id="trainer-topic"
        type="text"
        maxLength={200}
        value={value.topic}
        disabled={disabled}
        placeholder={t('trainer.intake.topicPlaceholder')}
        onChange={(event) => onChange({ ...value, topic: event.target.value })}
        className="min-h-10 w-full rounded-xl border border-teal-ink/15 bg-surface px-3.5 text-sm outline-none focus-visible:border-teal-ink/40"
      />
    </div>

    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={disabled || !isIntakeComplete(value)}
        onClick={onStart}
        className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-full border border-teal-ink/20 bg-teal-ink px-5 py-2 text-sm font-semibold text-surface transition-colors duration-150 hover:bg-emerald-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink disabled:cursor-not-allowed disabled:opacity-40"
      >
        {t('trainer.intake.start')}
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onSkip}
        className="cursor-pointer text-xs font-semibold text-teal-ink underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-ink"
      >
        {t('trainer.intake.skip')}
      </button>
    </div>
    </div>
  );
}
