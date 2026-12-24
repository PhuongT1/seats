import { registrationWorkflow } from "./registration.workflow";
import { withLockedQueue } from "./queue.postgres";

export const { register, cancel } = registrationWorkflow(withLockedQueue);
