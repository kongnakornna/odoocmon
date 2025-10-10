import { registry } from "@web/core/registry";
import { Interaction } from "@web/public/interaction";
import { getDataURLFromFile } from "@web/core/utils/urls";
import { checkFileSize } from "@web/core/utils/files";
import { _t } from "@web/core/l10n/translation";
import { browser } from "@web/core/browser/browser";

export class PortalProfileEditor extends Interaction {
    static selector = ".o_portal_profile_card";

    dynamicContent = {
        ".o_file_upload": { "t-on-change": this.onFileChange },
        ".o_portal_profile_pic_edit": {
            "t-on-click.prevent": this.onEditProfile,
            "t-att-class": () => ({ disabled: this.disabled }),
        },
        ".o_portal_profile_pic_clear": {
            "t-on-click.prevent": this.onClearProfile,
            "t-att-class": () => ({ disabled: this.disabled }),
        },
    };

    setup() {
        this.disabled = false;
        this.notification = this.services.notification;
        this.fileInputEl = this.el.querySelector(".o_file_upload");
        this.profileImgEl = this.el.querySelector(".o_profile_picture_img");
        this.profileImgData = null;
    }

    onEditProfile() {
        this.fileInputEl.click();
    }

    onClearProfile() {
        this.profileImgData = null;
        this.profileImgEl.src = "/web/static/img/placeholder.png";
        this.save();
    }

    async onFileChange() {
        const file = this.fileInputEl.files[0];
        // Validate file size
        if (!checkFileSize(file.size, this.notification)) {
            return;
        }
        const dataUrl = await getDataURLFromFile(file);
        if (!file.size) {
            console.warn(`Error uploading file: ${file.name}`);
            this.notification.add(_t("There was a problem while uploading your file."), {
                type: "danger",
            });
            return;
        }
        await this.onUploadProfile({
            type: file.type,
            data: dataUrl.split(",")[1],
        });
        await this.save();
    }

    async onUploadProfile({ type, data }) {
        this.profileImgEl.src = `data:${type};base64,${data}`;
        this.profileImgData = data;
    }

    async save() {
        this.disabled = true;
        this.image_1920 = this.profileImgData;
        try {
            await this.services.orm.write(
                "res.users",
                [parseInt(this.profileImgEl.dataset.userId)],
                { image_1920: this.image_1920 }
            );
        } catch {
            this.notification.add(_t("An error occurred while saving your profile."), {
                type: "danger",
            });
        } finally {
            browser.location.reload();
        }
    }
}

registry.category("public.interactions").add("portal.portal_profile_editor", PortalProfileEditor);
