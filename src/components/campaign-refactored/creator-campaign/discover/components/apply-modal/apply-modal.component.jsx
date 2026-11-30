import CustomButton from "@/common/components/custom-button/custom-button.component";
import CustomInput from "@/common/components/custom-input/custom-input.component";
import CitySelect from "@/common/components/dropdowns/city-select/city-select.component";
import CountrySelect from "@/common/components/dropdowns/country-select/country-select.component";
import Modal from "@/common/components/modal/modal.component";
import TextArea from "@/common/components/text-area/text-area.component";
import { Check, Info, ListChecks, MapPin, Megaphone, Pencil, Store } from "lucide-react";
import useApplyModal from "./use-apply-modal.hook";

const APPLY_STEPS = ["Confirm details", "Send application"];

function ApplyStepper({ step, onSelect }) {
  return (
    <div
      className="grid grid-cols-2 overflow-hidden rounded-lg"
      role="tablist"
      aria-label="Application steps"
    >
      {APPLY_STEPS.map((label, index) => {
        const number = index + 1;
        const active = step === number;
        return (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(number)}
            className={`flex h-11 w-full items-center justify-center gap-2 px-3 text-sm font-semibold leading-none ${
              active ? "bg-primary text-white" : "bg-gray-100 text-gray-500 hover:bg-gray-200"
            }`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold leading-none ${
                active ? "!bg-white !text-indigo-800" : "bg-white text-gray-700 ring-1 ring-gray-300"
              }`}
            >
              {number}
            </span>
            {label}
          </button>
        );
      })}
    </div>
  );
}

function AddressField({ label, value, wide = false }) {
  return (
    <div
      className={`min-w-0 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 ${wide ? "sm:col-span-2" : ""}`}
    >
      <p className="text-[11px] font-medium text-gray-500">{label}</p>
      <p className="mt-0.5 break-words text-sm text-gray-900">{value}</p>
    </div>
  );
}

function AddressSummary({ address }) {
  const fields = [
    ["Address line 1", address.street],
    ["Address line 2", address.line2],
    ["Address line 3", address.line3],
    ["City", address.city],
    ["State or province", address.state],
    ["Postal code", address.zipCode],
    ["Country", address.country],
    ["Mobile number", address.mobile],
  ]
    .map(([label, value]) => [label, String(value || "").trim()])
    .filter(([, value]) => value);

  if (!fields.length) {
    return <p className="text-sm text-gray-500">No shipping address saved yet.</p>;
  }

  const detailCount = fields.filter(([label]) => label !== "Address line 1").length;

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {fields.map(([label, value], index) => {
        const isStreet = label === "Address line 1";
        const isLastDetail = !isStreet && index === fields.length - 1 && detailCount % 2 === 1;
        return (
          <AddressField key={label} label={label} value={value} wide={isStreet || isLastDetail} />
        );
      })}
    </div>
  );
}

function MetaCard({ icon: Icon, label, value }) {
  const text = String(value || "").trim();
  if (!text) return null;
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-lg border border-gray-200 px-3 py-2">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-gray-500">{label}</p>
        <p className="truncate text-sm font-semibold text-gray-900">{text}</p>
      </div>
    </div>
  );
}

function AddressAction({ children, onClick, icon: Icon, solid = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-medium leading-none ${
        solid
          ? "bg-primary text-white hover:bg-indigo-700"
          : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
      }`}
    >
      {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
      {children}
    </button>
  );
}

export default function ApplyModal({ show, campaign, onClose, onApplied }) {
  const {
    step,
    address,
    editing,
    addressConfirmed,
    saveToProfile,
    setSaveToProfile,
    answers,
    message,
    setMessage,
    addressError,
    questionError,
    questions,
    countrySelection,
    citySelection,
    countryCode,
    isApplying,
    submittingAs,
    handleAddressChange,
    handleCountrySelect,
    handleCitySelect,
    handleAnswerChange,
    startEdit,
    confirmAddress,
    saveEdit,
    goNext,
    goBack,
    submit,
  } = useApplyModal({ show, campaign, onApplied });

  return (
    <Modal show={show} title="Apply to campaign" onClose={onClose} size="lg">
      <div className="flex flex-col gap-4">
        <ApplyStepper
          step={step}
          onSelect={(number) => {
            if (number === 1 && step === 2) goBack();
            if (number === 2 && step === 1) goNext();
          }}
        />

        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <MetaCard icon={Store} label="Brand" value={campaign?.brandName} />
            <MetaCard icon={Megaphone} label="Campaign" value={campaign?.title} />
          </div>

          {step === 1 ? (
            <>
              <section className="rounded-lg border border-gray-200">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg border-b border-gray-200 bg-gray-50 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <h3 className="text-sm font-semibold text-gray-900">Shipping address</h3>
                    {addressConfirmed ? (
                      <span className="inline-flex h-5 items-center gap-1 rounded-full bg-green-100 px-2 text-[11px] font-semibold leading-none text-green-700">
                        <Check className="h-3 w-3" />
                        Confirmed
                      </span>
                    ) : null}
                  </div>
                  <div className="ml-auto flex items-center gap-3">
                    {editing ? (
                      <>
                        <label className="inline-flex items-center gap-2 text-xs font-medium leading-none text-gray-700">
                          <input
                            type="checkbox"
                            className="h-4 w-4"
                            checked={saveToProfile}
                            onChange={(event) => setSaveToProfile(event.target.checked)}
                          />
                          Save to my profile
                        </label>
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="inline-flex h-8 items-center justify-center rounded-md bg-primary px-2.5 text-xs font-medium leading-none text-white hover:bg-indigo-700"
                        >
                          Save address
                        </button>
                      </>
                    ) : (
                      <>
                        <AddressAction onClick={startEdit} icon={Pencil}>
                          Edit
                        </AddressAction>
                        {addressConfirmed ? null : (
                          <AddressAction onClick={confirmAddress} icon={Check} solid>
                            Confirm
                          </AddressAction>
                        )}
                      </>
                    )}
                  </div>
                </div>
                <div className="space-y-3 p-3">
                  {editing ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="relative z-30">
                        <CountrySelect
                          label="Country"
                          name="country"
                          value={countrySelection}
                          onChange={handleCountrySelect}
                          isRequired
                        />
                      </div>
                      <div className="relative z-20">
                        <CitySelect
                          label="City"
                          name="city"
                          countryCode={countryCode}
                          countryCodes={countryCode ? [countryCode] : []}
                          value={citySelection}
                          onChange={handleCitySelect}
                          isRequired
                        />
                      </div>
                      <CustomInput
                        label="Address line 1"
                        name="street"
                        value={address.street}
                        onChange={(event) => handleAddressChange("street", event.target.value)}
                        isRequired
                      />
                      <CustomInput
                        label="Address line 2 (Optional)"
                        name="line2"
                        value={address.line2}
                        onChange={(event) => handleAddressChange("line2", event.target.value)}
                      />
                      <CustomInput
                        label="Address line 3 (Optional)"
                        name="line3"
                        value={address.line3}
                        onChange={(event) => handleAddressChange("line3", event.target.value)}
                      />
                      <CustomInput
                        label="State or province"
                        name="state"
                        value={address.state}
                        onChange={(event) => handleAddressChange("state", event.target.value)}
                        isRequired
                      />
                      <CustomInput
                        label="Postal code"
                        name="zipCode"
                        value={address.zipCode}
                        onChange={(event) => handleAddressChange("zipCode", event.target.value)}
                        isRequired
                      />
                      <CustomInput
                        label="Mobile number (Optional)"
                        name="mobile"
                        value={address.mobile}
                        onChange={(event) => handleAddressChange("mobile", event.target.value)}
                        placeholder="For delivery updates"
                      />
                    </div>
                  ) : (
                    <AddressSummary address={address} />
                  )}

                  {addressError ? <p className="text-xs text-red-600">{addressError}</p> : null}
                </div>
              </section>

              {questions.length ? (
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <ListChecks className="h-4 w-4 text-primary" />
                    <h3 className="text-sm font-semibold text-gray-900">Campaign questions</h3>
                  </div>
                  {questions.map((question) => (
                    <TextArea
                      key={question}
                      label={question}
                      name={question}
                      value={answers[question] || ""}
                      onChange={(event) => handleAnswerChange(question, event.target.value)}
                      rows={2}
                      isRequired
                    />
                  ))}
                  {questionError ? <p className="text-xs text-red-600">{questionError}</p> : null}
                </section>
              ) : null}
            </>
          ) : (
            <div className="space-y-2">
              <TextArea
                label="Application message"
                placeholder="Tell the brand why you are a fit"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={4}
                className="!border !border-gray-400"
              />
              <p className="flex items-start gap-2 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs leading-5 text-indigo-800">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden />
                <span>
                  Accept terms & sign records that you agree to the campaign brief and CleerCut
                  creator terms. Apply without signing sends the application without that agreement.
                </span>
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-gray-200 pt-4 sm:flex-row sm:items-center sm:justify-end">
          {step === 1 ? (
            <>
              <CustomButton text="Cancel" className="btn-cancel sm:mr-auto" onClick={onClose} />
              <CustomButton text="Next" className="btn-primary" onClick={goNext} />
            </>
          ) : (
            <>
              <CustomButton
                text="Back"
                className="btn-cancel sm:mr-auto"
                onClick={goBack}
                disabled={isApplying}
              />
              <CustomButton
                text="Apply without signing"
                className="btn-outline"
                onClick={() => submit(false)}
                disabled={isApplying}
                loading={submittingAs === "apply"}
              />
              <CustomButton
                text="Accept terms & sign"
                className="btn-primary"
                onClick={() => submit(true)}
                disabled={isApplying}
                loading={submittingAs === "sign"}
              />
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
